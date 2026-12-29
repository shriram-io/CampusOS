import { useState } from 'react';
import { ArrowRight, KeyRound, Mail, ShieldCheck, UserPlus } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { StudentRecord, UserRole } from '../types';

interface OtpAuthScreenProps {
  onAuthenticated: (payload: {
    role: UserRole;
    fullName: string;
    email: string;
    newStudent?: StudentRecord;
  }) => void;
}

type Step = 'email' | 'otp' | 'onboarding';

export function OtpAuthScreen({ onAuthenticated }: OtpAuthScreenProps) {
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [role, setRole] = useState<UserRole>('student');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  // Student first-time onboarding fields
  const [fullName, setFullName] = useState('');
  const [rollNo, setRollNo] = useState('');
  const [phone, setPhone] = useState('');
  const [classId, setClassId] = useState('cls-se-cse-a');

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (!email.trim()) return;

    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { error: otpError } = await supabase.auth.signInWithOtp({
          email: email.trim(),
          options: { shouldCreateUser: true },
        });
        if (otpError) {
          setError(otpError.message);
          return;
        }
        setInfo('6-digit OTP sent to ' + email.trim() + '. Check your inbox.');
      } else {
        setInfo('Demo Mode active (no Supabase .env). Use any 6-digit code (e.g. 123456).');
      }
      setStep('otp');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (otp.trim().length < 6) {
      setError('Enter the 6-digit OTP code.');
      return;
    }

    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { data, error: verifyError } = await supabase.auth.verifyOtp({
          email: email.trim(),
          token: otp.trim(),
          type: 'email',
        });
        if (verifyError || !data.user) {
          setError(verifyError?.message ?? 'Invalid or expired OTP.');
          return;
        }

        const { data: profile } = await supabase
          .from('profiles')
          .select('role, full_name, onboarding_complete')
          .eq('id', data.user.id)
          .maybeSingle();

        if (!profile || !profile.onboarding_complete) {
          if (role === 'student') {
            setStep('onboarding');
            return;
          }
          await supabase.from('profiles').upsert({
            id: data.user.id,
            email: email.trim(),
            role,
            full_name: email.trim().split('@')[0],
            onboarding_complete: true,
          });
          onAuthenticated({ role, fullName: email.trim().split('@')[0], email: email.trim() });
          return;
        }

        onAuthenticated({
          role: profile.role as UserRole,
          fullName: profile.full_name || email.trim(),
          email: email.trim(),
        });
      } else {
        // Local Demo Mode fallback
        if (role === 'student') {
          setStep('onboarding');
        } else {
          onAuthenticated({
            role,
            fullName: role === 'hod' ? 'Dr. R. Deshmukh (HOD)' : 'Prof. S. Nair',
            email: email.trim(),
          });
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!fullName.trim() || !rollNo.trim()) {
      setError('Full Name and Roll Number are required.');
      return;
    }

    setLoading(true);
    try {
      const studentId = `stu-${Date.now()}`;
      if (isSupabaseConfigured && supabase) {
        const { data: authData } = await supabase.auth.getUser();
        const userId = authData.user?.id;
        if (!userId) {
          setError('Session expired. Please sign in again.');
          setStep('email');
          return;
        }

        const { error: profileErr } = await supabase.from('profiles').upsert({
          id: userId,
          email: email.trim(),
          full_name: fullName.trim(),
          role: 'student',
          roll_no: rollNo.trim().toUpperCase(),
          phone: phone.trim(),
          onboarding_complete: true,
        });
        if (profileErr) {
          setError(profileErr.message);
          return;
        }

        const { error: enrollErr } = await supabase.from('enrollments').upsert({
          classroom_id: classId,
          student_id: userId,
          fees_total: 60000,
          fees_paid: 0,
        });
        if (enrollErr) {
          setError(enrollErr.message);
          return;
        }
      }

      const newStudent: StudentRecord = {
        id: studentId,
        rollNo: rollNo.trim().toUpperCase(),
        name: fullName.trim(),
        email: email.trim(),
        classId,
        counts: { theoryAttended: 0, theoryTotal: 0, practicalAttended: 0, practicalTotal: 0 },
        feesTotal: 60000,
        feesPaid: 0,
      };

      onAuthenticated({
        role: 'student',
        fullName: fullName.trim(),
        email: email.trim(),
        newStudent,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-semibold text-slate-900">CampusOS</h1>
            <p className="text-xs text-slate-500">Email OTP Login &amp; Onboarding</p>
          </div>
        </div>

        {info && (
          <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
            {info}
          </div>
        )}
        {error && (
          <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
            {error}
          </div>
        )}

        {step === 'email' && (
          <form onSubmit={handleSendOtp} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">Role</label>
              <div className="grid grid-cols-3 gap-2">
                {(['student', 'faculty', 'hod'] as UserRole[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={`min-h-[40px] rounded-lg border text-xs font-semibold capitalize transition ${
                      role === r
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">Email Address</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@college.edu"
                  className="min-h-[44px] w-full rounded-lg border border-slate-200 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-slate-900"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-slate-900 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
            >
              {loading ? 'Sending OTP...' : 'Send 6-Digit OTP'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}

        {step === 'otp' && (
          <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Enter 6-Digit OTP
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  className="min-h-[44px] w-full rounded-lg border border-slate-200 pl-9 pr-3 text-center font-mono text-base tracking-[0.35em] text-slate-900 outline-none focus:border-slate-900"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="min-h-[44px] w-full rounded-lg bg-slate-900 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
            >
              {loading ? 'Verifying...' : 'Verify & Continue'}
            </button>

            <button
              type="button"
              onClick={() => setStep('email')}
              className="w-full text-xs font-medium text-slate-500 hover:text-slate-800"
            >
              Use a different email
            </button>
          </form>
        )}

        {step === 'onboarding' && (
          <form onSubmit={handleCompleteOnboarding} className="mt-6 space-y-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
              <UserPlus className="h-4 w-4 text-emerald-600" />
              Complete Student Profile
            </div>

            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Full Name (as per college ID)"
              className="min-h-[44px] w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 outline-none focus:border-slate-900"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={rollNo}
                onChange={(e) => setRollNo(e.target.value)}
                placeholder="Roll No (e.g. CS2401)"
                className="min-h-[44px] w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 outline-none focus:border-slate-900"
              />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Mobile Number"
                className="min-h-[44px] w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 outline-none focus:border-slate-900"
              />
            </div>
            <select
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              className="min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-slate-900"
            >
              <option value="cls-se-cse-a">SE-CSE-A (Sem III)</option>
              <option value="cls-se-cse-b">SE-CSE-B (Sem III)</option>
            </select>

            <button
              type="submit"
              disabled={loading}
              className="min-h-[44px] w-full rounded-lg bg-emerald-600 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
            >
              {loading ? 'Saving Profile...' : 'Save & Enter Dashboard'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

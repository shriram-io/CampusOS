import { useState } from 'react';
import { ArrowRight, KeyRound, Lock, Mail, ShieldCheck, UserPlus } from 'lucide-react';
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

type AuthMode = 'login' | 'signup';
type SignupStep = 'details' | 'otp' | 'onboarding';

export function OtpAuthScreen({ onAuthenticated }: OtpAuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [signupStep, setSignupStep] = useState<SignupStep>('details');

  const [role, setRole] = useState<UserRole>('student');
  const [identifier, setIdentifier] = useState(''); // email or username
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');

  // First-time student onboarding fields
  const [fullName, setFullName] = useState('');
  const [rollNo, setRollNo] = useState('');
  const [phone, setPhone] = useState('');
  const [classId, setClassId] = useState('cls-se-cse-a');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const resetMessages = () => {
    setError(null);
    setInfo(null);
  };

  // --- LOGIN (Email/Username + Password, NO OTP) ---
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!identifier.trim() || !password) {
      setError('Enter your email/username and password.');
      return;
    }

    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { data, error: signInErr } = await supabase.auth.signInWithPassword({
          email: identifier.trim(),
          password,
        });
        if (signInErr || !data.user) {
          setError(signInErr?.message ?? 'Invalid email or password.');
          return;
        }
        const { data: profile } = await supabase
          .from('profiles')
          .select('role, full_name')
          .eq('id', data.user.id)
          .maybeSingle();

        onAuthenticated({
          role: (profile?.role as UserRole) ?? role,
          fullName: profile?.full_name || identifier.trim(),
          email: data.user.email ?? identifier.trim(),
        });
      } else {
        // Local Demo Mode
        onAuthenticated({
          role,
          fullName:
            role === 'hod'
              ? 'Dr. R. Deshmukh (HOD)'
              : role === 'faculty'
              ? 'Prof. S. Nair'
              : identifier.trim().split('@')[0] || 'Student',
          email: identifier.trim(),
        });
      }
    } finally {
      setLoading(false);
    }
  };

  // --- SIGNUP STEP 1: Create account & send OTP ---
  const handleSignupStart = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!identifier.trim() || password.length < 6) {
      setError('Enter a valid email and a password of at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { error: signUpErr } = await supabase.auth.signUp({
          email: identifier.trim(),
          password,
        });
        if (signUpErr) {
          setError(signUpErr.message);
          return;
        }
        setInfo('6-digit OTP sent to ' + identifier.trim() + '. Check your inbox.');
      } else {
        setInfo('Demo Mode active: use any 6-digit OTP (e.g., 123456) to verify signup.');
      }
      setSignupStep('otp');
    } finally {
      setLoading(false);
    }
  };

  // --- SIGNUP STEP 2: Verify OTP ---
  const handleVerifySignupOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (otp.trim().length < 6) {
      setError('Enter the 6-digit OTP code.');
      return;
    }

    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { data, error: verifyErr } = await supabase.auth.verifyOtp({
          email: identifier.trim(),
          token: otp.trim(),
          type: 'signup',
        });
        if (verifyErr || !data.user) {
          setError(verifyErr?.message ?? 'Invalid or expired OTP.');
          return;
        }
      }

      if (role === 'student') {
        setSignupStep('onboarding');
      } else {
        onAuthenticated({
          role,
          fullName: identifier.trim().split('@')[0],
          email: identifier.trim(),
        });
      }
    } finally {
      setLoading(false);
    }
  };

  // --- SIGNUP STEP 3: Student Onboarding Form (auto-adds to HOD roster) ---
  const handleCompleteOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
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
          setError('Session expired. Please sign up again.');
          setSignupStep('details');
          return;
        }

        const { error: profileErr } = await supabase.from('profiles').upsert({
          id: userId,
          email: identifier.trim(),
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
        email: identifier.trim(),
        classId,
        counts: { theoryAttended: 0, theoryTotal: 0, practicalAttended: 0, practicalTotal: 0 },
        feesTotal: 60000,
        feesPaid: 0,
      };

      onAuthenticated({
        role: 'student',
        fullName: fullName.trim(),
        email: identifier.trim(),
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
            <p className="text-xs text-slate-500">
              {mode === 'login' ? 'Sign in with email & password' : 'Create account with OTP verification'}
            </p>
          </div>
        </div>

        {/* Mode Switcher: Sign In vs Sign Up */}
        <div className="mt-5 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              resetMessages();
            }}
            className={`min-h-[38px] rounded-lg text-xs font-semibold transition ${
              mode === 'login' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setSignupStep('details');
              resetMessages();
            }}
            className={`min-h-[38px] rounded-lg text-xs font-semibold transition ${
              mode === 'signup' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Sign Up
          </button>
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

        {/* --- SIGN IN FORM (NO OTP) --- */}
        {mode === 'login' && (
          <form onSubmit={handleLogin} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">Workspace Role</label>
              <div className="grid grid-cols-3 gap-2">
                {(['student', 'faculty', 'hod'] as UserRole[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={`min-h-[38px] rounded-lg border text-xs font-semibold capitalize transition ${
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
              <label className="mb-1.5 block text-xs font-medium text-slate-700">Email / Username</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="student@college.edu"
                  className="min-h-[44px] w-full rounded-lg border border-slate-200 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="min-h-[44px] w-full rounded-lg border border-slate-200 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-slate-900"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-slate-900 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
            >
              {loading ? 'Signing in...' : `Sign In as ${role.toUpperCase()}`}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}

        {/* --- SIGN UP STEP 1: Email + Password --- */}
        {mode === 'signup' && signupStep === 'details' && (
          <form onSubmit={handleSignupStart} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">Role</label>
              <div className="grid grid-cols-3 gap-2">
                {(['student', 'faculty', 'hod'] as UserRole[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={`min-h-[38px] rounded-lg border text-xs font-semibold capitalize transition ${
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
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="you@college.edu"
                  className="min-h-[44px] w-full rounded-lg border border-slate-200 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">Create Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="min-h-[44px] w-full rounded-lg border border-slate-200 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-slate-900"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-slate-900 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
            >
              {loading ? 'Sending OTP...' : 'Continue & Send OTP'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}

        {/* --- SIGN UP STEP 2: Verify 6-Digit OTP --- */}
        {mode === 'signup' && signupStep === 'otp' && (
          <form onSubmit={handleVerifySignupOtp} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Enter 6-Digit Verification OTP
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
              {loading ? 'Verifying...' : 'Verify OTP'}
            </button>

            <button
              type="button"
              onClick={() => setSignupStep('details')}
              className="w-full text-xs font-medium text-slate-500 hover:text-slate-800"
            >
              Back to email &amp; password
            </button>
          </form>
        )}

        {/* --- SIGN UP STEP 3: Student Onboarding Form --- */}
        {mode === 'signup' && signupStep === 'onboarding' && (
          <form onSubmit={handleCompleteOnboarding} className="mt-5 space-y-3.5">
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

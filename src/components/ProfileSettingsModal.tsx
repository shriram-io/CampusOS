import { useEffect, useState } from 'react';
import { Building2, Copy, Check, Save, User, X } from 'lucide-react';
import { fetchInstitutionClasses, type ClassItem } from '../lib/classes';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { UserRole } from '../types';

interface ProfileSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  role: UserRole;
  userEmail: string;
  onProfileUpdated?: (fullName: string) => void;
}

export function ProfileSettingsModal({
  isOpen,
  onClose,
  role,
  userEmail,
  onProfileUpdated,
}: ProfileSettingsModalProps) {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [branch, setBranch] = useState('');
  const [designation, setDesignation] = useState('');
  const [rollNo, setRollNo] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [institutionName, setInstitutionName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (!isOpen || !isSupabaseConfigured || !supabase) return;

    let active = true;
    setLoading(true);
    setMessage(null);

    (async () => {
      const { data: authData } = await supabase.auth.getUser();
      const userId = authData.user?.id;
      if (!userId || !active) {
        setLoading(false);
        return;
      }

      const [profileRes, classList, enrollmentRes] = await Promise.all([
        supabase
          .from('profiles')
          .select('full_name, phone, roll_no, branch, designation, institution_id')
          .eq('id', userId)
          .single(),
        role === 'student' ? fetchInstitutionClasses() : Promise.resolve([]),
        role === 'student'
          ? supabase
              .from('enrollments')
              .select('classroom_id')
              .eq('student_id', userId)
              .maybeSingle()
          : Promise.resolve({ data: null }),
      ]);

      if (!active) return;

      if (profileRes.data) {
        setFullName(profileRes.data.full_name ?? '');
        setPhone(profileRes.data.phone ?? '');
        setRollNo(profileRes.data.roll_no ?? '');
        setBranch(profileRes.data.branch ?? '');
        setDesignation(
          profileRes.data.designation ??
            (role === 'hod' ? 'Head of Department' : role === 'faculty' ? 'Assistant Professor' : '')
        );

        if (profileRes.data.institution_id) {
          const { data: inst } = await supabase
            .from('institutions')
            .select('name, join_code')
            .eq('id', profileRes.data.institution_id)
            .maybeSingle();
          if (active && inst) {
            setInstitutionName(inst.name ?? '');
            setJoinCode(inst.join_code ?? '');
          }
        }
      }

      if (role === 'student') {
        setClasses(classList);
        const currentClass = enrollmentRes.data?.classroom_id;
        setSelectedClassId(currentClass || classList[0]?.id || '');
      }

      setLoading(false);
    })();

    return () => {
      active = false;
    };
  }, [isOpen, role]);

  if (!isOpen) return null;

  const handleCopyCode = async () => {
    if (!joinCode) return;
    await navigator.clipboard.writeText(joinCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    if (!fullName.trim()) {
      setMessage({ type: 'err', text: 'Full name is required.' });
      return;
    }

    if (role === 'student' && classes.length > 0 && !selectedClassId) {
      setMessage({ type: 'err', text: 'Please select your class.' });
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      setMessage({ type: 'err', text: 'Supabase is not configured.' });
      return;
    }

    setSaving(true);
    const { data: authData } = await supabase.auth.getUser();
    const userId = authData.user?.id;

    if (!userId) {
      setSaving(false);
      setMessage({ type: 'err', text: 'Session expired. Please sign in again.' });
      return;
    }

    const updatePayload: {
      full_name: string;
      phone: string;
      branch: string;
      designation: string;
      roll_no?: string;
      onboarding_complete?: boolean;
    } = {
      full_name: fullName.trim(),
      phone: phone.trim(),
      branch: branch.trim(),
      designation: designation.trim(),
    };

    if (role === 'student') {
      updatePayload.roll_no = rollNo.trim().toUpperCase();
      updatePayload.onboarding_complete = true;
    }

    const { error } = await supabase
      .from('profiles')
      .update(updatePayload)
      .eq('id', userId);

    if (error) {
      setSaving(false);
      setMessage({ type: 'err', text: error.message });
      return;
    }

    if (role === 'student' && selectedClassId) {
      const { data: existing } = await supabase
        .from('enrollments')
        .select('id')
        .eq('student_id', userId)
        .maybeSingle();

      if (existing?.id) {
        await supabase
          .from('enrollments')
          .update({ classroom_id: selectedClassId })
          .eq('id', existing.id);
      } else {
        await supabase.from('enrollments').insert({
          student_id: userId,
          classroom_id: selectedClassId,
        });
      }
    }

    setSaving(false);
    onProfileUpdated?.(fullName.trim());
    setMessage({ type: 'ok', text: 'Profile saved successfully.' });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
              <User className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Edit Profile</h2>
              <p className="text-[11px] text-slate-500">
                {userEmail || 'Account'} • {role.toUpperCase()}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {loading ? (
          <p className="py-6 text-center text-xs text-slate-500">Loading profile...</p>
        ) : (
          <form onSubmit={handleSave} className="space-y-3.5">
            {(institutionName || joinCode) && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                  <Building2 className="h-3.5 w-3.5" />
                  <span>Connected Workplace</span>
                </div>
                <p className="mt-1 text-xs font-semibold text-slate-900">
                  {institutionName || 'Unnamed Institution'}
                </p>
                {joinCode && (
                  <div className="mt-2 flex items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
                    <span className="font-mono text-xs font-medium text-slate-700">
                      Join Code: {joinCode}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-slate-900"
                    >
                      {copied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
                className="min-h-[40px] w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 outline-none focus:border-slate-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Phone Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  className="min-h-[40px] w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 outline-none focus:border-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Branch / Dept</label>
                <input
                  type="text"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  placeholder="e.g., CSE"
                  className="min-h-[40px] w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 outline-none focus:border-slate-900"
                />
              </div>
            </div>

            {(role === 'hod' || role === 'faculty') && (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Designation</label>
                <input
                  type="text"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  placeholder={role === 'hod' ? 'Head of Department' : 'Assistant Professor'}
                  className="min-h-[40px] w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 outline-none focus:border-slate-900"
                />
              </div>
            )}

            {role === 'student' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Roll Number</label>
                  <input
                    type="text"
                    value={rollNo}
                    onChange={(e) => setRollNo(e.target.value.toUpperCase())}
                    placeholder="CS2026-042"
                    className="min-h-[40px] w-full rounded-lg border border-slate-300 px-3 py-2 text-xs uppercase text-slate-900 outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Class / Division</label>
                  <select
                    value={selectedClassId}
                    onChange={(e) => setSelectedClassId(e.target.value)}
                    className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-slate-900"
                  >
                    {classes.length === 0 ? (
                      <option value="">No classes added yet</option>
                    ) : (
                      classes.map((cls) => (
                        <option key={cls.id} value={cls.id}>
                          {cls.name} ({cls.year_level})
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>
            )}

            {message && (
              <div
                className={`rounded-lg px-3 py-2 text-xs font-medium ${
                  message.type === 'ok'
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'bg-rose-50 text-rose-700'
                }`}
              >
                {message.text}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[38px] rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

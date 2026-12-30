import { useEffect, useState } from 'react';
import { Save, User, X } from 'lucide-react';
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
  const [rollNo, setRollNo] = useState('');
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

      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name, phone, roll_no')
        .eq('id', userId)
        .single();

      if (active && profile) {
        setFullName(profile.full_name ?? '');
        setPhone(profile.phone ?? '');
        setRollNo(profile.roll_no ?? '');
      }
      if (active) setLoading(false);
    })();

    return () => {
      active = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    if (!fullName.trim()) {
      setMessage({ type: 'err', text: 'Full name is required.' });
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
      roll_no?: string;
      onboarding_complete?: boolean;
    } = {
      full_name: fullName.trim(),
      phone: phone.trim(),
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

    // Ensure student has an enrollments row so they appear in the HOD roster
    if (role === 'student') {
      const { data: existingEnrollment } = await supabase
        .from('enrollments')
        .select('id')
        .eq('student_id', userId)
        .maybeSingle();

      if (!existingEnrollment) {
        const { data: firstClass } = await supabase
          .from('classes')
          .select('id')
          .limit(1)
          .maybeSingle();

        if (firstClass?.id) {
          await supabase.from('enrollments').insert({
            student_id: userId,
            classroom_id: firstClass.id,
          });
        }
      }
    }

    setSaving(false);

    onProfileUpdated?.(fullName.trim());
    setMessage({ type: 'ok', text: 'Profile updated successfully.' });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-900">
              <User className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Edit Profile</h2>
              <p className="text-[11px] text-slate-500">{userEmail} • {role.toUpperCase()}</p>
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
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
                className="min-h-[40px] w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 outline-none focus:border-blue-900"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Phone Number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g., 9876543210"
                className="min-h-[40px] w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 outline-none focus:border-blue-900"
              />
            </div>

            {role === 'student' && (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Roll Number</label>
                <input
                  type="text"
                  value={rollNo}
                  onChange={(e) => setRollNo(e.target.value.toUpperCase())}
                  placeholder="e.g., CS2026-042"
                  className="min-h-[40px] w-full rounded-lg border border-slate-300 px-3 py-2 text-xs uppercase text-slate-900 outline-none focus:border-blue-900"
                />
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
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-blue-900 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-60"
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


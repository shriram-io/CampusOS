import { useEffect, useMemo, useState } from 'react';
import { Bell, Search, X } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';

interface FeeStudentRow {
  id: string;
  fullName: string;
  rollNo: string;
  pendingAmount: number;
}

export function FeesLedgerPanel() {
  const [query, setQuery] = useState('');
  const [students, setStudents] = useState<FeeStudentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [noticeTarget, setNoticeTarget] = useState<FeeStudentRow | null>(null);
  const [noticeText, setNoticeText] = useState('');
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      if (isSupabaseConfigured && supabase) {
        const { data } = await supabase
          .from('profiles')
          .select('id, full_name, roll_no')
          .eq('role', 'student')
          .order('full_name', { ascending: true });

        if (active && data) {
          setStudents(
            data.map((s: any) => ({
              id: s.id,
              fullName: s.full_name || 'Unnamed Student',
              rollNo: s.roll_no || '—',
              pendingAmount: 0,
            }))
          );
        }
      }
      if (active) setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) => s.fullName.toLowerCase().includes(q) || s.rollNo.toLowerCase().includes(q)
    );
  }, [query, students]);

  const handleSendNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noticeTarget || !noticeText.trim()) return;
    if (!isSupabaseConfigured || !supabase) return;

    setSending(true);
    const { data: authData } = await supabase.auth.getUser();
    const userId = authData.user?.id;
    const { data: profile } = userId
      ? await supabase.from('profiles').select('institution_id').eq('id', userId).maybeSingle()
      : { data: null };

    if (userId && profile?.institution_id) {
      const { error } = await supabase.from('notices').insert({
        institution_id: profile.institution_id,
        title: `Fee Reminder — ${noticeTarget.fullName}`,
        body: noticeText.trim(),
        notice_date: new Date().toISOString().slice(0, 10),
        target_student_id: noticeTarget.id,
        created_by: userId,
      });

      if (!error) {
        setToast(`In-app fee notice sent to ${noticeTarget.fullName}.`);
        setTimeout(() => setToast(null), 3500);
        setNoticeTarget(null);
        setNoticeText('');
      }
    }
    setSending(false);
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Fees Ledger</h2>
          <p className="text-xs text-slate-500">
            Search any student by name or roll number to review fees and send an in-app notice.
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search student name or roll no..."
            className="min-h-[38px] w-full rounded-lg border border-slate-300 pl-8 pr-3 text-xs text-slate-900 outline-none focus:border-slate-900"
          />
        </div>
      </div>

      {toast && (
        <div className="mb-3 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
          {toast}
        </div>
      )}

      {loading ? (
        <p className="py-6 text-center text-xs text-slate-500">Loading students...</p>
      ) : filtered.length === 0 ? (
        <p className="py-6 text-center text-xs text-slate-500">No matching students found.</p>
      ) : (
        <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
          {filtered.map((student) => (
            <div
              key={student.id}
              className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
            >
              <div>
                <p className="text-xs font-medium text-slate-900">{student.fullName}</p>
                <p className="text-[11px] text-slate-500">{student.rollNo}</p>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`text-xs font-semibold ${
                    student.pendingAmount > 0 ? 'text-rose-600' : 'text-emerald-700'
                  }`}
                >
                  {student.pendingAmount > 0
                    ? `₹${student.pendingAmount.toLocaleString('en-IN')} pending`
                    : 'No dues'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setNoticeTarget(student);
                    setNoticeText(
                      `Dear ${student.fullName}, please clear your pending fee balance at the earliest.`
                    );
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Bell className="h-3 w-3" />
                  Send Notice
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {noticeTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">
                Fee Notice for {noticeTarget.fullName}
              </h3>
              <button
                type="button"
                onClick={() => setNoticeTarget(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSendNotice} className="space-y-3">
              <textarea
                rows={4}
                required
                value={noticeText}
                onChange={(e) => setNoticeText(e.target.value)}
                placeholder="Write the fee reminder message..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 outline-none focus:border-slate-900"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setNoticeTarget(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sending}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  {sending ? 'Sending...' : 'Send In-App Notice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

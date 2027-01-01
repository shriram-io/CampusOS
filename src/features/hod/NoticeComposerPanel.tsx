import { useEffect, useState } from 'react';
import { Calendar, Megaphone, Send } from 'lucide-react';
import { fetchInstitutionClasses, type ClassItem } from '../../lib/classes';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';

interface NoticeItem {
  id: string;
  title: string;
  body: string;
  notice_date: string;
  target_classes: string[];
}

export function NoticeComposerPanel() {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [selectedClassIds, setSelectedClassIds] = useState<string[]>([]);
  const [noticeDate, setNoticeDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const classRows = await fetchInstitutionClasses();
      if (!active) return;
      setClasses(classRows);

      if (isSupabaseConfigured && supabase) {
        const { data } = await supabase
          .from('notices')
          .select('id, title, body, notice_date, target_classes')
          .order('created_at', { ascending: false })
          .limit(5);
        if (active && data) {
          setNotices(data as NoticeItem[]);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const toggleClass = (id: string) => {
    setSelectedClassIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!title.trim() || !body.trim()) {
      setFeedback({ type: 'err', text: 'Title and message are required.' });
      return;
    }
    if (selectedClassIds.length === 0) {
      setFeedback({ type: 'err', text: 'Select at least one target class.' });
      return;
    }
    if (!isSupabaseConfigured || !supabase) {
      setFeedback({ type: 'err', text: 'Supabase is not configured.' });
      return;
    }

    setSaving(true);
    const { data: authData } = await supabase.auth.getUser();
    const userId = authData.user?.id;
    const { data: profile } = userId
      ? await supabase.from('profiles').select('institution_id').eq('id', userId).maybeSingle()
      : { data: null };

    if (!userId || !profile?.institution_id) {
      setSaving(false);
      setFeedback({ type: 'err', text: 'Could not verify your institution profile.' });
      return;
    }

    const { data, error } = await supabase
      .from('notices')
      .insert({
        institution_id: profile.institution_id,
        title: title.trim(),
        body: body.trim(),
        notice_date: noticeDate,
        target_classes: selectedClassIds,
        created_by: userId,
      })
      .select('id, title, body, notice_date, target_classes')
      .single();

    setSaving(false);
    if (error || !data) {
      setFeedback({ type: 'err', text: error?.message ?? 'Failed to publish notice.' });
      return;
    }

    setNotices((prev) => [data as NoticeItem, ...prev.slice(0, 4)]);
    setTitle('');
    setBody('');
    setSelectedClassIds([]);
    setFeedback({ type: 'ok', text: 'Notice published to selected classes.' });
  };

  const classNameMap = new Map(classes.map((c) => [c.id, c.name]));

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-4 flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white">
          <Megaphone className="h-4 w-4" />
        </div>
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Announcements &amp; Notice Composer</h2>
          <p className="text-xs text-slate-500">
            Select one or more classes and set the circulation date.
          </p>
        </div>
      </div>

      <form onSubmit={handlePublish} className="space-y-3.5">
        <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Notice Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Unit Test Schedule Released"
              className="min-h-[40px] w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 outline-none focus:border-slate-900"
            />
          </div>
          <div>
            <label className="mb-1 flex items-center gap-1 text-xs font-medium text-slate-700">
              <Calendar className="h-3.5 w-3.5" />
              Circulation Date
            </label>
            <input
              type="date"
              value={noticeDate}
              onChange={(e) => setNoticeDate(e.target.value)}
              className="min-h-[40px] w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 outline-none focus:border-slate-900"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">
            Target Classes ({selectedClassIds.length} selected)
          </label>
          <div className="flex flex-wrap gap-2">
            {classes.length === 0 ? (
              <span className="text-xs text-slate-500">No classes available yet.</span>
            ) : (
              classes.map((cls) => {
                const selected = selectedClassIds.includes(cls.id);
                return (
                  <button
                    key={cls.id}
                    type="button"
                    onClick={() => toggleClass(cls.id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                      selected
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {cls.name}
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">Message</label>
          <textarea
            rows={3}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write the announcement details for the selected classes..."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 outline-none focus:border-slate-900"
          />
        </div>

        {feedback && (
          <div
            className={`rounded-lg px-3 py-2 text-xs font-medium ${
              feedback.type === 'ok'
                ? 'bg-emerald-50 text-emerald-800'
                : 'bg-rose-50 text-rose-700'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60"
          >
            <Send className="h-3.5 w-3.5" />
            {saving ? 'Publishing...' : 'Publish Notice'}
          </button>
        </div>
      </form>

      {notices.length > 0 && (
        <div className="mt-5 border-t border-slate-100 pt-4">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Recent Notices
          </p>
          <div className="space-y-2">
            {notices.map((n) => (
              <div key={n.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                  <span className="text-[11px] text-slate-500">{n.notice_date}</span>
                </div>
                <p className="mt-1 text-xs text-slate-600">{n.body}</p>
                {n.target_classes?.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {n.target_classes.map((cid) => (
                      <span
                        key={cid}
                        className="rounded bg-white px-2 py-0.5 text-[10px] font-medium text-slate-700 ring-1 ring-slate-200"
                      >
                        {classNameMap.get(cid) ?? cid}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

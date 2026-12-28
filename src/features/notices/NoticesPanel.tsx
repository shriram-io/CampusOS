import { useState } from 'react';
import { Bell, Plus, Trash2 } from 'lucide-react';
import type { UserRole } from '../../types';

export interface NoticeItem {
  id: string;
  title: string;
  category: 'Circular' | 'Exam' | 'Assignment' | 'Event';
  author: string;
  date: string;
  body: string;
}

interface NoticesPanelProps {
  role: UserRole;
  notices: NoticeItem[];
  onAdd?: (notice: NoticeItem) => void;
  onDelete?: (id: string) => void;
}

const BADGE_STYLES: Record<NoticeItem['category'], string> = {
  Circular: 'bg-slate-100 text-slate-700',
  Exam: 'bg-rose-50 text-rose-700',
  Assignment: 'bg-amber-50 text-amber-700',
  Event: 'bg-emerald-50 text-emerald-700',
};

export function NoticesPanel({ role, notices, onAdd, onDelete }: NoticesPanelProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<NoticeItem['category']>('Circular');
  const [body, setBody] = useState('');

  const canPost = (role === 'hod' || role === 'faculty') && Boolean(onAdd);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !onAdd) return;

    onAdd({
      id: `notice-${Date.now()}`,
      title: title.trim(),
      category,
      author: role === 'hod' ? 'HOD Office' : 'Faculty',
      date: new Date().toISOString().slice(0, 10),
      body: body.trim(),
    });

    setTitle('');
    setBody('');
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="flex items-center gap-2">
        <Bell className="h-4 w-4 text-slate-700" />
        <h2 className="text-sm font-semibold text-slate-900">
          {canPost ? 'Announcements & Notice Composer' : 'Campus Notices'}
        </h2>
      </div>

      {canPost && (
        <form onSubmit={handleSubmit} className="mt-4 space-y-3 rounded-lg border border-slate-100 bg-slate-50 p-4">
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Notice title (e.g., Mid-Sem Exam Timetable)"
              className="min-w-[200px] flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 outline-none focus:border-slate-900"
              required
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as NoticeItem['category'])}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none"
            >
              <option value="Circular">Circular</option>
              <option value="Exam">Exam</option>
              <option value="Assignment">Assignment</option>
              <option value="Event">Event</option>
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Short details or deadline..."
              className="min-w-[200px] flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 outline-none focus:border-slate-900"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Post Notice
            </button>
          </div>
        </form>
      )}

      <div className="mt-4 divide-y divide-slate-100">
        {notices.length === 0 ? (
          <p className="py-4 text-center text-xs text-slate-500">No active notices.</p>
        ) : (
          notices.map((notice) => (
            <div key={notice.id} className="flex items-start justify-between gap-3 py-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${BADGE_STYLES[notice.category]}`}>
                    {notice.category}
                  </span>
                  <h3 className="text-sm font-semibold text-slate-900">{notice.title}</h3>
                </div>
                {notice.body && <p className="mt-1 text-xs text-slate-600">{notice.body}</p>}
                <p className="mt-1 text-[11px] text-slate-400">
                  {notice.author} • {notice.date}
                </p>
              </div>

              {canPost && onDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(notice.id)}
                  className="rounded-md p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                  title="Remove notice"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </section>
  );
}

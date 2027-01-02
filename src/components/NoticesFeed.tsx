import { useEffect, useState } from 'react';
import { Bell, Calendar } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { UserRole } from '../types';

interface NoticeRow {
  id: string;
  title: string;
  body: string;
  notice_date: string;
  target_classes: string[] | null;
  target_student_id: string | null;
  created_at: string;
}

interface NoticesFeedProps {
  role: UserRole;
  title?: string;
}

export function NoticesFeed({ role, title = 'Notices & Announcements' }: NoticesFeedProps) {
  const [notices, setNotices] = useState<NoticeRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let active = true;
    (async () => {
      setLoading(true);
      const { data: authData } = await supabase.auth.getUser();
      const userId = authData.user?.id;
      if (!userId || !active) {
        setLoading(false);
        return;
      }

      const [profileRes, enrollmentRes, noticesRes] = await Promise.all([
        supabase
          .from('profiles')
          .select('assigned_class_id')
          .eq('id', userId)
          .maybeSingle(),
        role === 'student'
          ? supabase
              .from('enrollments')
              .select('classroom_id')
              .eq('student_id', userId)
              .maybeSingle()
          : Promise.resolve({ data: null }),
        supabase
          .from('notices')
          .select('id, title, body, notice_date, target_classes, target_student_id, created_at')
          .order('notice_date', { ascending: false })
          .order('created_at', { ascending: false })
          .limit(20),
      ]);

      if (!active) return;

      const userClassId =
        role === 'student'
          ? enrollmentRes.data?.classroom_id ?? null
          : profileRes.data?.assigned_class_id ?? null;

      const allRows = (noticesRes.data ?? []) as NoticeRow[];

      const visible = allRows.filter((n) => {
        // Direct student fee notice: only visible to that specific student (and HOD)
        if (n.target_student_id) {
          return role === 'hod' || n.target_student_id === userId;
        }
        // Broadcast / class-targeted notice
        const targets = n.target_classes ?? [];
        if (targets.length === 0) return true;
        if (role === 'hod') return true;
        if (role === 'faculty') return !userClassId || targets.includes(userClassId);
        return Boolean(userClassId && targets.includes(userClassId));
      });

      setNotices(visible);
      setLoading(false);
    })();

    return () => {
      active = false;
    };
  }, [role]);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-3 flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
          <Bell className="h-4 w-4" />
        </div>
        <div>
          <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
          <p className="text-xs text-slate-500">
            Live updates filtered for your class and account.
          </p>
        </div>
      </div>

      {loading ? (
        <p className="py-4 text-center text-xs text-slate-500">Loading notices...</p>
      ) : notices.length === 0 ? (
        <p className="py-4 text-center text-xs text-slate-500">No notices for you yet.</p>
      ) : (
        <div className="space-y-2.5">
          {notices.map((n) => (
            <article
              key={n.id}
              className={`rounded-xl border p-3.5 ${
                n.target_student_id
                  ? 'border-amber-200 bg-amber-50/70'
                  : 'border-slate-100 bg-slate-50'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-slate-900">{n.title}</h3>
                <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                  <Calendar className="h-3 w-3" />
                  {n.notice_date}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-700">{n.body}</p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}


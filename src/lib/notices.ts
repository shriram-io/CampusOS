import { isSupabaseConfigured, supabase } from './supabase';

export type NoticePriority = 'normal' | 'high' | 'exam';

export interface NoticeRow {
  id: string;
  class_id: string | null;
  subject_id: string | null;
  title: string;
  body: string;
  due_date: string | null;
  priority: NoticePriority;
  created_by: string;
  created_at: string;
}

export interface CreateNoticeInput {
  classId: string | null;
  subjectId?: string | null;
  title: string;
  body: string;
  dueDate?: string | null;
  priority: NoticePriority;
}

export async function fetchNoticesFromDb(): Promise<NoticeRow[]> {
  if (!isSupabaseConfigured || !supabase) return [];

  const { data, error } = await supabase
    .from('notices')
    .select('id, class_id, subject_id, title, body, due_date, priority, created_by, created_at')
    .order('created_at', { ascending: false });

  if (error || !data) return [];
  return data as NoticeRow[];
}

export async function createNoticeInDb(
  input: CreateNoticeInput
): Promise<{ notice: NoticeRow | null; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { notice: null, error: 'Supabase is not configured.' };
  }

  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) {
    return { notice: null, error: 'You must be signed in to post a notice.' };
  }

  const { data, error } = await supabase
    .from('notices')
    .insert({
      class_id: input.classId,
      subject_id: input.subjectId ?? null,
      title: input.title,
      body: input.body,
      due_date: input.dueDate ?? null,
      priority: input.priority,
      created_by: authData.user.id,
    })
    .select('id, class_id, subject_id, title, body, due_date, priority, created_by, created_at')
    .single();

  if (error || !data) {
    return { notice: null, error: error?.message ?? 'Failed to publish notice.' };
  }

  return { notice: data as NoticeRow, error: null };
}

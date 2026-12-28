import { isSupabaseConfigured, supabase } from './supabase';
import type { LeaveRequest } from '../features/attendance/LeaveRequestPanel';
import type { StudentRecord, UserRole } from '../types';

export interface AuthSessionUser {
  id: string;
  email: string;
  role: UserRole;
  fullName: string;
}

export async function signInWithSupabase(
  email: string,
  password: string
): Promise<{ user: AuthSessionUser | null; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { user: null, error: 'Supabase not configured; use Demo Mode.' };
  }

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    return { user: null, error: error?.message ?? 'Invalid login credentials.' };
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, email, role, full_name')
    .eq('id', data.user.id)
    .single();

  if (profileError || !profile) {
    return { user: null, error: 'Profile record missing for this account.' };
  }

  return {
    user: {
      id: profile.id,
      email: profile.email,
      role: profile.role as UserRole,
      fullName: profile.full_name,
    },
    error: null,
  };
}

export async function signOutFromSupabase(): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.auth.signOut();
  }
}

export async function fetchStudentsFromDb(): Promise<StudentRecord[] | null> {
  if (!isSupabaseConfigured || !supabase) return null;

  const { data, error } = await supabase
    .from('enrollments')
    .select('classroom_id, fees_total, fees_paid, profiles!inner(id, full_name, email, roll_no)');

  if (error || !data) return null;

  return data.map((row: Record<string, unknown>) => {
    const profile = row.profiles as Record<string, string>;
    return {
      id: profile.id,
      rollNo: profile.roll_no ?? 'N/A',
      name: profile.full_name,
      email: profile.email,
      classId: String(row.classroom_id),
      counts: { theoryAttended: 0, theoryTotal: 0, practicalAttended: 0, practicalTotal: 0 },
      feesTotal: Number(row.fees_total ?? 0),
      feesPaid: Number(row.fees_paid ?? 0),
    };
  });
}

export async function updateLeaveRequestStatus(
  id: string,
  status: 'approved' | 'rejected'
): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return true; // Local fallback succeeds
  const { error } = await supabase.from('leave_requests').update({ status }).eq('id', id);
  return !error;
}

export async function submitLeaveRequestToDb(
  req: Omit<LeaveRequest, 'id' | 'status'>
): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return true;
  const { error } = await supabase.from('leave_requests').insert({
    student_id: req.studentId,
    type: req.type,
    session_type: req.sessionType,
    sessions_count: req.sessionsCount,
    date: req.date,
    reason: req.reason,
    status: 'pending',
  });
  return !error;
}

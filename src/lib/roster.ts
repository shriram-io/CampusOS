import { supabase, isSupabaseConfigured } from './supabase';

export interface LiveStudentRecord {
  id: string;
  email: string;
  full_name: string;
  roll_no: string;
  phone: string;
  classroom_id: string;
  classroom_name: string;
  fees_total: number;
  fees_paid: number;
  onboarding_complete: boolean;
}

export async function fetchLiveStudents(): Promise<LiveStudentRecord[]> {
  if (!isSupabaseConfigured || !supabase) return [];

  const { data, error } = await supabase
    .from('enrollments')
    .select(`
      classroom_id,
      fees_total,
      fees_paid,
      classes ( name ),
      profiles!inner (
        id,
        email,
        full_name,
        roll_no,
        phone,
        onboarding_complete,
        role
      )
    `);

  if (error) {
    console.error('Failed to fetch live students:', error.message);
    return [];
  }

  return (data ?? []).map((row: any) => ({
    id: row.profiles.id,
    email: row.profiles.email,
    full_name: row.profiles.full_name ?? 'Unnamed Student',
    roll_no: row.profiles.roll_no ?? 'PENDING',
    phone: row.profiles.phone ?? '',
    classroom_id: row.classroom_id,
    classroom_name: row.classes?.name ?? row.classroom_id,
    fees_total: Number(row.fees_total ?? 60000),
    fees_paid: Number(row.fees_paid ?? 0),
    onboarding_complete: Boolean(row.profiles.onboarding_complete),
  }));
}

import { isSupabaseConfigured, supabase } from './supabase';

export interface AttendanceSessionRow {
  id: string;
  classroom_id: string;
  classroom_name: string;
  year_level: string;
  subject_name: string;
  faculty_name: string;
  session_date: string;
  lecture_slot: string;
  present_count: number;
  absent_count: number;
  student_records?: { rollNo: string; name: string; status: 'present' | 'absent'; rawStatus?: string }[];
  created_at: string;
}

export async function fetchAttendanceSessionsByDate(
  sessionDate: string
): Promise<AttendanceSessionRow[]> {
  if (!isSupabaseConfigured || !supabase) return [];

  const { data, error } = await supabase
    .from('attendance_sessions')
    .select(`
      id,
      classroom_id,
      subject_name,
      faculty_name, profiles:created_by ( full_name ),
      session_date,
      lecture_slot,
      present_count,
      absent_count, student_records,
      created_at,
      classes ( name, year_level )
    `)
    .eq('session_date', sessionDate)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Failed to fetch attendance sessions:', error.message);
    return [];
  }

  return (data ?? []).map((row: any) => ({
    id: row.id,
    classroom_id: row.classroom_id,
    classroom_name: row.classes?.name ?? row.classroom_id,
    year_level: row.classes?.year_level ?? '1st Year',
    subject_name: row.subject_name,
    faculty_name: (row.profiles?.full_name || row.faculty_name), profiles:created_by ( full_name ),
    session_date: row.session_date,
    lecture_slot: row.lecture_slot,
    present_count: Number(row.present_count ?? 0),
    absent_count: Number(row.absent_count ?? 0),
    created_at: row.created_at,
  }));
}



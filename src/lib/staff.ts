import { isSupabaseConfigured, supabase } from './supabase';

export interface StaffInviteRow {
  id: string;
  email: string;
  full_name: string;
  role: 'faculty' | 'hod';
  created_at: string;
}

export async function fetchStaffInvitesFromDb(): Promise<StaffInviteRow[]> {
  if (!isSupabaseConfigured || !supabase) return [];

  const { data, error } = await supabase
    .from('staff_invites')
    .select('id, email, full_name, role, created_at')
    .order('created_at', { ascending: false });

  if (error || !data) return [];
  return data as StaffInviteRow[];
}

export async function inviteStaffByEmail(
  email: string,
  fullName: string,
  role: 'faculty' | 'hod' = 'faculty'
): Promise<{ invite: StaffInviteRow | null; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { invite: null, error: 'Supabase is not configured.' };
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !fullName.trim()) {
    return { invite: null, error: 'Name and email are required.' };
  }

  const { data: authData } = await supabase.auth.getUser();

  const { data, error } = await supabase
    .from('staff_invites')
    .upsert(
      {
        email: normalizedEmail,
        full_name: fullName.trim(),
        role,
        invited_by: authData.user?.id ?? null,
      },
      { onConflict: 'email' }
    )
    .select('id, email, full_name, role, created_at')
    .single();

  if (error || !data) {
    return { invite: null, error: error?.message ?? 'Failed to invite staff.' };
  }

  return { invite: data as StaffInviteRow, error: null };
}

export async function removeStaffInvite(
  id: string
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Supabase is not configured.' };
  }

  const { error } = await supabase
    .from('staff_invites')
    .delete()
    .eq('id', id);

  return { error: error ? error.message : null };
}

import { isSupabaseConfigured, supabase } from './supabase';

export interface InstitutionInfo {
  id: string;
  name: string;
  branch_name: string;
  join_code: string | null;
}

export async function fetchMyInstitution(): Promise<InstitutionInfo | null> {
  if (!isSupabaseConfigured || !supabase) return null;

  const { data: authData } = await supabase.auth.getUser();
  const userId = authData.user?.id;
  if (!userId) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('institution_id')
    .eq('id', userId)
    .single();

  if (!profile?.institution_id) return null;

  const { data, error } = await supabase
    .from('institutions')
    .select('id, name, branch_name, join_code')
    .eq('id', profile.institution_id)
    .single();

  if (error || !data) return null;
  return data as InstitutionInfo;
}

export async function updateMyInstitution(
  id: string,
  updates: { name: string; branch_name: string; join_code: string }
): Promise<{ institution: InstitutionInfo | null; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { institution: null, error: 'Supabase is not configured.' };
  }

  const { data, error } = await supabase
    .from('institutions')
    .update({
      name: updates.name.trim(),
      branch_name: updates.branch_name.trim(),
      join_code: updates.join_code.trim().toUpperCase(),
    })
    .eq('id', id)
    .select('id, name, branch_name, join_code')
    .single();

  if (error || !data) {
    return { institution: null, error: error?.message ?? 'Failed to update institution.' };
  }

  return { institution: data as InstitutionInfo, error: null };
}

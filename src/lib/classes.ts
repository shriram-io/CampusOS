import { isSupabaseConfigured, supabase } from './supabase';

export interface ClassItem {
  id: string;
  name: string;
  year_level: string;
}

export async function fetchInstitutionClasses(): Promise<ClassItem[]> {
  if (!isSupabaseConfigured || !supabase) return [];

  const { data, error } = await supabase
    .from('classes')
    .select('id, name, year_level')
    .order('year_level', { ascending: true })
    .order('name', { ascending: true });

  if (error) {
    console.error('Failed to fetch classes:', error.message);
    return [];
  }

  return (data ?? []) as ClassItem[];
}

export async function createInstitutionClass(
  name: string,
  yearLevel: string
): Promise<{ item: ClassItem | null; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { item: null, error: 'Supabase is not configured.' };
  }

  const { data: authData } = await supabase.auth.getUser();
  const userId = authData.user?.id;
  if (!userId) return { item: null, error: 'Not authenticated.' };

  const { data: profile } = await supabase
    .from('profiles')
    .select('institution_id')
    .eq('id', userId)
    .single();

  if (!profile?.institution_id) {
    return { item: null, error: 'No institution linked to your profile.' };
  }

  const cleanName = name.trim().toUpperCase();
  const id = `cls-${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

  const { data, error } = await supabase
    .from('classes')
    .upsert({
      id,
      institution_id: profile.institution_id,
      name: cleanName,
      year_level: yearLevel,
    })
    .select('id, name, year_level')
    .single();

  if (error || !data) {
    return { item: null, error: error?.message ?? 'Failed to create class.' };
  }

  return { item: data as ClassItem, error: null };
}

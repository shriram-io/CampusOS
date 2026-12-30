import { isSupabaseConfigured, supabase } from './supabase';

export interface DocumentRow {
  id: string;
  student_id: string;
  doc_type: string;
  storage_path: string;
  file_size_bytes: number;
  uploaded_at: string;
}

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];

export async function fetchDocumentsFromDb(studentId?: string): Promise<DocumentRow[]> {
  if (!isSupabaseConfigured || !supabase) return [];

  let query = supabase
    .from('documents')
    .select('id, student_id, doc_type, storage_path, file_size_bytes, uploaded_at')
    .order('uploaded_at', { ascending: false });

  if (studentId) {
    query = query.eq('student_id', studentId);
  }

  const { data, error } = await query;
  if (error || !data) return [];
  return data as DocumentRow[];
}

export async function uploadStudentDocument(
  studentId: string,
  docType: string,
  file: File
): Promise<{ document: DocumentRow | null; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { document: null, error: 'Supabase is not configured.' };
  }
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    return { document: null, error: 'Only PDF, JPG, and PNG files are allowed.' };
  }
  if (file.size > MAX_FILE_BYTES) {
    return { document: null, error: 'File must be 5 MB or smaller.' };
  }

  const ext = file.name.split('.').pop()?.toLowerCase() ?? 'pdf';
  const storagePath = `${studentId}/${crypto.randomUUID()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('documents')
    .upload(storagePath, file, { contentType: file.type, upsert: false });

  if (uploadError) {
    return { document: null, error: uploadError.message };
  }

  const { data, error: dbError } = await supabase
    .from('documents')
    .insert({
      student_id: studentId,
      doc_type: docType,
      storage_path: storagePath,
      file_size_bytes: file.size,
    })
    .select('id, student_id, doc_type, storage_path, file_size_bytes, uploaded_at')
    .single();

  if (dbError || !data) {
    return { document: null, error: dbError?.message ?? 'Failed to save document metadata.' };
  }

  return { document: data as DocumentRow, error: null };
}

export async function getSignedDocumentUrl(storagePath: string): Promise<string | null> {
  if (!isSupabaseConfigured || !supabase) return null;

  // 10-minute expiry (600 seconds) per SRS NFR-03 & rules.md
  const { data, error } = await supabase.storage
    .from('documents')
    .createSignedUrl(storagePath, 600);

  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}

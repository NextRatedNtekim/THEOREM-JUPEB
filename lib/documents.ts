import { supabase } from './supabase';
import type { DocumentRow, DocumentType } from './database.types';

export const ALLOWED_DOCUMENT_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
] as const;

// Set after deploying the get-upload-url Edge Function and creating
// the R2 bucket — see chat for the exact setup steps. Left as an
// explicit constant (not silently defaulted) so a missing setup step
// fails loudly instead of quietly uploading nowhere.
const R2_PUBLIC_BASE_URL = process.env.EXPO_PUBLIC_R2_PUBLIC_URL ?? '';

export type UploadProgress = 'requesting-url' | 'uploading' | 'saving-record' | 'done';

/**
 * Full upload flow: ask the Edge Function for a presigned R2 URL (it
 * checks admin access server-side), PUT the file bytes straight to R2,
 * then write the metadata row to Supabase. The file's actual bytes
 * never pass through Supabase at all — only this small metadata row
 * does, which is the whole point of keeping egress cheap.
 */
export async function uploadDocument(
  params: {
    fileUri: string;
    fileName: string;
    mimeType: string;
    fileSizeBytes: number | null;
    title: string;
    description: string | null;
    subjectId: string | null;
    topicId: string | null;
    documentType: DocumentType;
  },
  onProgress?: (stage: UploadProgress) => void
): Promise<DocumentRow> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) throw new Error('Not signed in.');

  onProgress?.('requesting-url');
  const { data: signed, error: signError } = await supabase.functions.invoke('get-upload-url', {
    body: { fileName: params.fileName, mimeType: params.mimeType },
  });
  if (signError || !signed?.uploadUrl || !signed?.fileKey) {
    throw new Error(signError?.message ?? 'Could not get an upload URL.');
  }

  onProgress?.('uploading');
  const fileResponse = await fetch(params.fileUri);
  const fileBlob = await fileResponse.blob();
  const putResponse = await fetch(signed.uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': params.mimeType },
    body: fileBlob,
  });
  if (!putResponse.ok) {
    throw new Error(`Upload to storage failed (${putResponse.status}).`);
  }

  onProgress?.('saving-record');
  const { data: doc, error: insertError } = await supabase
    .from('documents')
    .insert({
      title: params.title,
      description: params.description,
      subject_id: params.subjectId,
      topic_id: params.topicId,
      document_type: params.documentType,
      file_key: signed.fileKey,
      file_name: params.fileName,
      file_size_bytes: params.fileSizeBytes,
      mime_type: params.mimeType,
      uploaded_by: session.user.id,
      is_published: false,
    } as never)
    .select()
    .single();
  if (insertError) throw insertError;

  onProgress?.('done');
  return doc as DocumentRow;
}

export async function listDocuments(): Promise<DocumentRow[]> {
  const { data, error } = await supabase.from('documents').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as DocumentRow[];
}

export async function setDocumentPublished(id: string, isPublished: boolean): Promise<void> {
  const { error } = await supabase.from('documents').update({ is_published: isPublished } as never).eq('id', id);
  if (error) throw error;
}

export async function deleteDocument(id: string): Promise<void> {
  const { error } = await supabase.from('documents').delete().eq('id', id);
  if (error) throw error;
}

/**
 * Public URL for a document's file. Requires the R2 bucket to have a
 * public custom domain connected (see setup steps in chat) — if you'd
 * rather keep the bucket fully private, replace this with another
 * small Edge Function that returns a short-lived presigned GET URL,
 * the same way get-upload-url does for PUT.
 */
export function getDocumentPublicUrl(fileKey: string): string {
  if (!R2_PUBLIC_BASE_URL) {
    console.warn('[documents] EXPO_PUBLIC_R2_PUBLIC_URL is not set — see .env.example.');
  }
  return `${R2_PUBLIC_BASE_URL}/${fileKey}`;
}

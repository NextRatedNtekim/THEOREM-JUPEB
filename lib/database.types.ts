/**
 * Hand-written Supabase schema types (matches supabase/migrations/0001_init.sql).
 * If you later run `supabase gen types typescript`, that generated file can
 * replace this one — the shape below is intentionally the same.
 */
export type AcademicCategory = 'science' | 'management-social' | 'arts-humanities';
export type DocumentType = 'past_question' | 'study_note' | 'course_outline' | 'other';

export interface ProfileRow {
  id: string; // = auth.users.id
  email: string;
  display_name: string | null;
  avatar_url: string | null;
  university: string | null;
  academic_category: AcademicCategory | null;
  subject_ids: string[] | null;
  is_premium: boolean;
  is_admin: boolean;
  created_at: string;
  updated_at: string;
}

export interface DocumentRow {
  id: string;
  title: string;
  description: string | null;
  subject_id: string | null;
  topic_id: string | null;
  document_type: DocumentType;
  file_key: string;
  file_name: string;
  file_size_bytes: number | null;
  mime_type: string | null;
  is_published: boolean;
  uploaded_by: string;
  created_at: string;
  updated_at: string;
}

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: Partial<ProfileRow> & { id: string };
        Update: Partial<ProfileRow>;
        Relationships: [];
      };
      documents: {
        Row: DocumentRow;
        Insert: Partial<DocumentRow> & { title: string; document_type: DocumentType; file_key: string; file_name: string; uploaded_by: string };
        Update: Partial<DocumentRow>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
  };
}

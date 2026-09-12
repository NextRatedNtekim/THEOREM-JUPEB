/**
 * Hand-written Supabase schema types (matches supabase/migrations/0001_init.sql).
 * If you later run `supabase gen types typescript`, that generated file can
 * replace this one — the shape below is intentionally the same.
 */
export type AcademicCategory = 'science' | 'management-social' | 'arts-humanities';

export interface ProfileRow {
  id: string; // = auth.users.id
  email: string;
  display_name: string | null;
  avatar_url: string | null;
  university: string | null;
  academic_category: AcademicCategory | null;
  subject_ids: string[] | null;
  is_premium: boolean;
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
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
  };
}

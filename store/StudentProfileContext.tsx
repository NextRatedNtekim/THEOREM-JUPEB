import React, { createContext, useContext, useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';
import type { AcademicCategory, ProfileRow } from '../lib/database.types';
import { COMBINATION_SUBJECT_COUNT } from '../lib/session';

export { COMBINATION_SUBJECT_COUNT };

/**
 * Backed by the `profiles` table (see supabase/migrations/0001_init.sql).
 * Loads once a session exists, and every setter writes straight through
 * to Supabase (optimistic locally, rolled back on failure) so Profile
 * screens are always reading real persisted data rather than local
 * temporary state.
 */
type StudentProfileContextValue = {
  loading: boolean;
  error: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  track: AcademicCategory | null;
  university: string | null;
  subjectIds: string[];
  isPremium: boolean;
  isAdmin: boolean;
  isComplete: boolean;
  setTrack: (track: AcademicCategory) => Promise<void>;
  setUniversity: (university: string) => Promise<void>;
  setSubjectIds: (ids: string[]) => Promise<void>;
  setDisplayName: (name: string) => Promise<void>;
  setAvatarUrl: (url: string | null) => Promise<void>;
  refresh: () => Promise<void>;
  reset: () => void;
};

const StudentProfileContext = createContext<StudentProfileContextValue | null>(null);

export function StudentProfileProvider({ children }: { children: React.ReactNode }) {
  const { user, status } = useAuth();
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  const fetchProfile = useCallback(async () => {
    if (!user) {
      setProfile(null);
      setLoading(false);
      return;
    }
    const thisRequest = ++requestId.current;
    setLoading(true);
    setError(null);
    const { data, error: fetchError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();
    if (thisRequest !== requestId.current) return; // a newer fetch has since started
    if (fetchError) {
      // A brand-new user's row may not exist yet if the DB trigger hasn't
      // caught up — don't surface that as a scary error on first load.
      if (fetchError.code !== 'PGRST116') {
        setError('Could not load your profile. Pull to retry.');
      }
      setProfile(null);
    } else {
      setProfile(data as ProfileRow);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    if (status === 'loading') return;
    fetchProfile();
  }, [status, user?.id, fetchProfile]);

  // The `as any` on `.update()` below and the `as ProfileRow` cast on its
  // result work around a known @supabase/supabase-js typing fragility
  // where the generic `Database` inference collapses to `never` in this
  // project's full type-check pass — it does not affect runtime behavior,
  // and RLS (see supabase/migrations/0001_init.sql) is what actually
  // enforces which rows can be written, not this cast.
  const updateProfile = useCallback(
    async (patch: Partial<ProfileRow>) => {
      if (!user) throw new Error('Not signed in.');
      const previous = profile;
      setProfile((current) => (current ? { ...current, ...patch } : current)); // optimistic
      const { data, error: updateError } = await supabase
        .from('profiles')
        .update(patch as never)
        .eq('id', user.id)
        .select()
        .single();
      if (updateError) {
        setProfile(previous); // roll back
        setError('Could not save your changes. Please try again.');
        throw updateError;
      }
      setError(null);
      setProfile(data as ProfileRow);
    },
    [user, profile]
  );

  const setTrack = useCallback((track: AcademicCategory) => updateProfile({ academic_category: track }), [updateProfile]);
  const setUniversity = useCallback((university: string) => updateProfile({ university }), [updateProfile]);
  const setSubjectIds = useCallback((ids: string[]) => updateProfile({ subject_ids: ids }), [updateProfile]);
  const setDisplayName = useCallback((name: string) => updateProfile({ display_name: name }), [updateProfile]);
  const setAvatarUrl = useCallback((url: string | null) => updateProfile({ avatar_url: url }), [updateProfile]);

  const reset = useCallback(() => {
    setProfile(null);
  }, []);

  const subjectIds = profile?.subject_ids ?? [];
  const isComplete =
    !!profile?.academic_category && !!profile?.university && subjectIds.length === COMBINATION_SUBJECT_COUNT;

  const value = useMemo<StudentProfileContextValue>(
    () => ({
      loading,
      error,
      displayName: profile?.display_name ?? null,
      avatarUrl: profile?.avatar_url ?? null,
      track: profile?.academic_category ?? null,
      university: profile?.university ?? null,
      subjectIds,
      isPremium: profile?.is_premium ?? false,
      isAdmin: profile?.is_admin ?? false,
      isComplete,
      setTrack,
      setUniversity,
      setSubjectIds,
      setDisplayName,
      setAvatarUrl,
      refresh: fetchProfile,
      reset,
    }),
    [loading, error, profile, subjectIds, isComplete, setTrack, setUniversity, setSubjectIds, setDisplayName, setAvatarUrl, fetchProfile, reset]
  );

  return <StudentProfileContext.Provider value={value}>{children}</StudentProfileContext.Provider>;
}

export function useStudentProfile() {
  const ctx = useContext(StudentProfileContext);
  if (!ctx) throw new Error('useStudentProfile must be used within StudentProfileProvider');
  return ctx;
}

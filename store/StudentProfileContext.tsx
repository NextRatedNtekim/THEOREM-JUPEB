import React, { createContext, useContext, useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';
import type { AcademicCategory, ProfileRow } from '../lib/database.types';
import { useCombination } from './CombinationContext';

/**
 * Name and avatar come from the `profiles` table in Supabase (see
 * supabase/migrations/0001_init.sql); setters write straight through
 * (optimistic locally, rolled back on failure).
 *
 * CHANGED: track, university and subjects no longer live in `profiles`.
 * They come from the student's locked combination in the CMS (see
 * CombinationContext) — `track`/`university`/`subjectIds`/`isComplete` keep
 * their old names so existing screens didn't change, but they are
 * read-only here: the only way to change them is an admin-approved request.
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
  /** True once the student has a (locked) combination. */
  isComplete: boolean;
  setDisplayName: (name: string) => Promise<void>;
  setAvatarUrl: (url: string | null) => Promise<void>;
  refresh: () => Promise<void>;
  reset: () => void;
};

const StudentProfileContext = createContext<StudentProfileContextValue | null>(null);

export function StudentProfileProvider({ children }: { children: React.ReactNode }) {
  const { user, status } = useAuth();
  const { state: combinationState, loading: combinationLoading, error: combinationError } = useCombination();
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

  const setDisplayName = useCallback((name: string) => updateProfile({ display_name: name }), [updateProfile]);
  const setAvatarUrl = useCallback((url: string | null) => updateProfile({ avatar_url: url }), [updateProfile]);

  const reset = useCallback(() => {
    setProfile(null);
  }, []);

  const combination = combinationState?.combination ?? null;
  const subjectIds = useMemo(() => combination?.subjects.map((s) => s.id) ?? [], [combination]);
  const isComplete = combination !== null;

  const value = useMemo<StudentProfileContextValue>(
    () => ({
      loading: loading || combinationLoading,
      error: error ?? combinationError,
      displayName: profile?.display_name ?? null,
      avatarUrl: profile?.avatar_url ?? null,
      track: (combination?.track.key as AcademicCategory | undefined) ?? null,
      university: combination?.university.name ?? null,
      subjectIds,
      isPremium: profile?.is_premium ?? false,
      isAdmin: profile?.is_admin ?? false,
      isComplete,
      setDisplayName,
      setAvatarUrl,
      refresh: fetchProfile,
      reset,
    }),
    [loading, combinationLoading, error, combinationError, profile, combination, subjectIds, isComplete, setDisplayName, setAvatarUrl, fetchProfile, reset]
  );

  return <StudentProfileContext.Provider value={value}>{children}</StudentProfileContext.Provider>;
}

export function useStudentProfile() {
  const ctx = useContext(StudentProfileContext);
  if (!ctx) throw new Error('useStudentProfile must be used within StudentProfileProvider');
  return ctx;
}

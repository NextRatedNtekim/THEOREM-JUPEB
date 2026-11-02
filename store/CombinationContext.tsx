import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from './AuthContext';
import { errorMessage } from '../lib/api';
import { markSetupComplete } from '../lib/session';
import {
  cancelCombinationChange,
  clearSetupCache,
  getCombinationState,
  requestCombinationChange,
  saveCombination,
  type CombinationInput,
  type CombinationState,
  type SetupTrack,
  type SetupUniversity,
} from '../services/setup';

/**
 * The student's subject combination — REAL, from the CMS.
 *
 * Locked after the first confirmation: the CMS refuses to overwrite it, and
 * the only way to change it is a request an admin approves (one per
 * month). Students who set theirs up before this existed are imported by
 * the CMS the first time they load it, so nobody redoes setup.
 *
 * `draft` is only the in-progress picks while moving through the three
 * setup screens (track → university → subjects). Nothing is saved until
 * `confirm()` at the end.
 */
type Draft = { track: SetupTrack | null; university: SetupUniversity | null };

type CombinationContextValue = {
  loading: boolean;
  error: string | null;
  state: CombinationState | null;
  draft: Draft;
  setDraftTrack: (track: SetupTrack) => void;
  setDraftUniversity: (university: SetupUniversity) => void;
  clearDraft: () => void;
  /** First setup (saves + locks) or, if already set, a change request. Throws ApiError on failure. */
  confirm: (input: CombinationInput, reason?: string) => Promise<'saved' | 'requested'>;
  cancelRequest: () => Promise<void>;
  refresh: () => Promise<void>;
};

const CombinationContext = createContext<CombinationContextValue | null>(null);
const EMPTY_DRAFT: Draft = { track: null, university: null };

export function CombinationProvider({ children }: { children: React.ReactNode }) {
  const { user, status } = useAuth();
  const [state, setState] = useState<CombinationState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const requestId = useRef(0);

  const refresh = useCallback(async () => {
    if (!user) return;
    const mine = ++requestId.current;
    setLoading(true);
    try {
      const next = await getCombinationState();
      if (mine !== requestId.current) return;
      setState(next);
      setError(null);
      if (next.combination) markSetupComplete(user.id);
    } catch (e) {
      if (mine === requestId.current) setError(errorMessage(e, 'Could not load your subjects.'));
    } finally {
      if (mine === requestId.current) setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (status === 'loading') return;
    if (!user) {
      requestId.current++; // drop any in-flight response for the previous account
      setState(null);
      setError(null);
      setDraft(EMPTY_DRAFT);
      setLoading(false);
      clearSetupCache();
      return;
    }
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, user?.id]);

  const confirm = useCallback(
    async (input: CombinationInput, reason?: string) => {
      const isChange = Boolean(state?.combination);
      if (isChange) await requestCombinationChange({ ...input, reason });
      else await saveCombination(input);
      setDraft(EMPTY_DRAFT);
      await refresh();
      return isChange ? ('requested' as const) : ('saved' as const);
    },
    [state?.combination, refresh]
  );

  const cancelRequest = useCallback(async () => {
    await cancelCombinationChange();
    await refresh();
  }, [refresh]);

  const value = useMemo<CombinationContextValue>(
    () => ({
      loading,
      error,
      state,
      draft,
      setDraftTrack: (track) => setDraft({ track, university: null }),
      setDraftUniversity: (university) => setDraft((d) => ({ ...d, university })),
      clearDraft: () => setDraft(EMPTY_DRAFT),
      confirm,
      cancelRequest,
      refresh,
    }),
    [loading, error, state, draft, confirm, cancelRequest, refresh]
  );

  return <CombinationContext.Provider value={value}>{children}</CombinationContext.Provider>;
}

export function useCombination() {
  const ctx = useContext(CombinationContext);
  if (!ctx) throw new Error('useCombination must be used within CombinationProvider');
  return ctx;
}

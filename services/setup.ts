/**
 * Student setup — tracks, universities and the student's locked subject
 * combination. All of it lives in the CMS (admins edit tracks, universities
 * and the number of subjects in Student Setup). This replaces the
 * hard-coded track cards, the 4-university list and the Supabase profile
 * columns the app used before.
 */
import { apiFetch } from '../lib/api';

export type SetupSubject = { id: string; name: string; code: string | null };
export type SetupTrack = {
  id: string;
  /** Stable key: 'science' | 'management-social' | 'arts-humanities'. */
  key: string;
  name: string;
  description: string;
  /** Preset chosen in the CMS (see constants/trackStyle.ts). */
  icon: string;
  color: string;
  subjects: SetupSubject[];
};
export type SetupUniversity = { id: string; name: string };
export type SetupOptions = { subjectsPerCombination: number; tracks: SetupTrack[]; universities: SetupUniversity[] };

const CACHE_TTL_MS = 60_000;
let cache: { at: number; data: SetupOptions } | null = null;

export function clearSetupCache() {
  cache = null;
}

export async function getSetupOptions(force = false): Promise<SetupOptions> {
  if (!force && cache && Date.now() - cache.at < CACHE_TTL_MS) return cache.data;
  const data = await apiFetch<SetupOptions>('/api/mobile/setup');
  cache = { at: Date.now(), data };
  return data;
}

export type CombinationSubject = { id: string; name: string; code: string | null };
export type Combination = {
  track: { id: string; key: string; name: string };
  university: { id: string | null; name: string };
  subjects: CombinationSubject[];
  lockedAt: string;
  lastChangedAt: string | null;
  nextChangeAllowedAt: string | null;
  /** True when the student may submit a change request right now. */
  canRequestChange: boolean;
};
export type PendingRequest = {
  id: string;
  track: { id: string; key: string; name: string };
  university: { id: string | null; name: string };
  subjects: CombinationSubject[];
  reason: string | null;
  createdAt: string;
};
export type CombinationState = {
  /** null = setup not finished yet. */
  combination: Combination | null;
  pendingRequest: PendingRequest | null;
  lastDecision: { status: 'APPROVED' | 'REJECTED'; adminNote: string | null; decidedAt: string } | null;
  subjectsPerCombination: number;
};

/** The student's locked combination. Students who set theirs up before the CMS had this are imported automatically. */
export const getCombinationState = () => apiFetch<CombinationState>('/api/mobile/profile/combination');

export type CombinationInput = { trackId: string; universityId: string; subjectIds: string[] };

/** First-time setup. Refused (409 COMBINATION_LOCKED) once a combination exists. */
export const saveCombination = (input: CombinationInput) =>
  apiFetch<{ combination: Combination }>('/api/mobile/profile/combination', { method: 'POST', body: JSON.stringify(input) });

/** Ask an admin to change the locked combination (once a month; nothing changes until approved). */
export const requestCombinationChange = (input: CombinationInput & { reason?: string }) =>
  apiFetch<{ requested: boolean }>('/api/mobile/profile/combination/change-request', { method: 'POST', body: JSON.stringify(input) });

export const cancelCombinationChange = () =>
  apiFetch<{ cancelled: number }>('/api/mobile/profile/combination/change-request', { method: 'DELETE' });

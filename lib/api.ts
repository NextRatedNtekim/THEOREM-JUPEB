// lib/api.ts
import { isAuthRetryableFetchError } from '@supabase/supabase-js';
import { supabase } from './supabase';

/**
 * Client for the THEOREM CMS mobile API (`/api/mobile/*`).
 *
 * Every request carries the student's Supabase access token; the CMS
 * verifies it server-side. Responses are JSON. Errors are normalised
 * into ApiError so screens can show a specific message (rate limited,
 * premium required, offline, …) instead of a generic failure.
 *
 * CHANGE (Stage 4): this file used to `throw` at import time when
 * EXPO_PUBLIC_API_BASE_URL was missing, which crashed the whole app
 * (every screen that imported it, directly or not) before it could even
 * render a message. The missing-config case is now reported when a
 * request is made, as an ordinary ApiError.
 */

const API_BASE_URL = (process.env.EXPO_PUBLIC_API_BASE_URL ?? '').trim().replace(/\/+$/, '');
const REQUEST_TIMEOUT_MS = 20000;

export function isApiConfigured() {
  return API_BASE_URL.length > 0;
}

export class ApiError extends Error {
  status: number;
  retryAfterSeconds?: number;
  /** Machine-readable code from the CMS, e.g. 'PREMIUM_REQUIRED'. */
  code?: string;
  /** For PREMIUM_REQUIRED: the locked section's id. */
  sectionId?: string | null;

  constructor(status: number, message: string, extra?: { retryAfterSeconds?: number; code?: string; sectionId?: string | null }) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.retryAfterSeconds = extra?.retryAfterSeconds;
    this.code = extra?.code;
    this.sectionId = extra?.sectionId;
  }

  get isPremiumRequired() {
    return this.status === 403 && this.code === 'PREMIUM_REQUIRED';
  }
  get isOffline() {
    return this.status === 0;
  }
}

export function queryString(params: Record<string, string | number | boolean | null | undefined>): string {
  const parts: string[] = [];
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
  }
  return parts.length ? `?${parts.join('&')}` : '';
}

async function getAccessToken(): Promise<string | null> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session?.access_token ?? null;
}

/**
 * Refreshes the session. `expired` is true ONLY when Supabase definitively
 * rejected the refresh token (revoked / reused / unknown) — a network
 * failure or timeout is NOT proof the session is dead, and must never log
 * the student out.
 */
async function refreshAccessToken(): Promise<{ token: string | null; expired: boolean }> {
  const { data, error } = await supabase.auth.refreshSession();
  if (data?.session) return { token: data.session.access_token, expired: false };
  const transient = error ? isAuthRetryableFetchError(error) : false;
  return { token: null, expired: !transient };
}

async function request(path: string, options: RequestInit, token: string): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
        Authorization: `Bearer ${token}`,
      },
    });
  } catch {
    throw new ApiError(0, 'Could not reach the server. Check your connection and try again.');
  } finally {
    clearTimeout(timer);
  }
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (!isApiConfigured()) {
    throw new ApiError(0, 'The app is missing its server address (EXPO_PUBLIC_API_BASE_URL).');
  }

  const token = await getAccessToken();
  if (!token) throw new ApiError(401, 'Not signed in');

  let response = await request(path, options, token);

  // A 401 can just mean the access token expired between getSession()
  // and the request. Refresh once and retry.
  //
  // FIX (stay signed in): this used to call supabase.auth.signOut() on ANY
  // failure here — including a refresh that failed only because the phone
  // was offline/slow, and a CMS that rejected a perfectly valid token (wrong
  // API URL, protected deployment, CMS auth config). That silently destroyed
  // the login, so students were asked to sign in again on a later open. Now
  // we sign out ONLY when Supabase itself says the session is dead, and only
  // on this device (scope: 'local').
  if (response.status === 401) {
    const refreshed = await refreshAccessToken();
    if (refreshed.token) {
      response = await request(path, options, refreshed.token);
      if (response.status === 401) {
        // Valid fresh token, CMS still says no → a server-side problem,
        // not an expired session. Keep the student signed in.
        throw new ApiError(401, 'The server could not verify your account right now. Please try again shortly.');
      }
    } else if (refreshed.expired) {
      await supabase.auth.signOut({ scope: 'local' });
      throw new ApiError(401, 'Your session has expired. Please sign in again.');
    } else {
      throw new ApiError(0, 'Could not reach the server. Check your connection and try again.');
    }
  }

  if (response.status === 429) {
    const retryAfter = Number(response.headers.get('Retry-After')) || 5;
    throw new ApiError(429, 'Too many requests. Please wait a moment.', { retryAfterSeconds: retryAfter });
  }

  if (!response.ok) {
    const body = await response.json().catch(() => ({} as Record<string, unknown>));
    // A 5xx with no readable body (e.g. a platform error page) used to show
    // as "Request failed (500)". Say what it means instead.
    const fallback =
      response.status >= 500
        ? 'The server ran into a problem. Please try again in a moment.'
        : `Request failed (${response.status})`;
    throw new ApiError(response.status, (body.error as string) ?? fallback, {
      code: body.code as string | undefined,
      sectionId: body.sectionId as string | null | undefined,
    });
  }

  return response.json();
}

/** Turns any thrown value into a message that is safe to show a student. */
export function errorMessage(e: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (e instanceof ApiError) {
    if (e.status === 429 && e.retryAfterSeconds) return `Too many requests. Try again in ${e.retryAfterSeconds}s.`;
    return e.message;
  }
  return fallback;
}

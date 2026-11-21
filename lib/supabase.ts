import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { createClient, type Session } from '@supabase/supabase-js';
import Constants from 'expo-constants';
import type { Database } from './database.types';

/**
 * Supabase client, configured for Expo/React Native.
 *
 * - Session persistence uses AsyncStorage (Supabase's own recommendation
 *   for RN — SecureStore has a ~2KB per-item limit which is too small
 *   for a full auth session payload, and would silently truncate it).
 * - Only the public URL + anon key ever ship in the app. The anon key
 *   is safe to embed client-side; access to user data is enforced by
 *   Postgres Row Level Security (see supabase/migrations/0001_init.sql),
 *   never by keeping the key secret.
 * - `detectSessionInUrl: false` because there's no browser URL to
 *   inspect on native.
 */

const supabaseUrl =
  process.env.EXPO_PUBLIC_SUPABASE_URL ?? Constants.expoConfig?.extra?.supabaseUrl;
const supabaseAnonKey =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? Constants.expoConfig?.extra?.supabaseAnonKey;

if (!supabaseUrl || !supabaseAnonKey) {
  // Fails loudly at startup rather than silently hitting a blank
  // backend — see .env.example / README for how to set these.
  console.warn(
    '[supabase] Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_ANON_KEY. ' +
      'Copy .env.example to .env and fill in your project values.'
  );
}

/**
 * The key Supabase stores the session under. This is EXACTLY the library's
 * own default (`sb-<project-ref>-auth-token`), spelled out so the app can
 * also read the saved login directly when the network is too slow to let
 * Supabase restore it (see readPersistedSession). Existing logins are
 * untouched because the key does not change.
 */
function defaultStorageKey(url: string): string | undefined {
  try {
    return `sb-${new URL(url).hostname.split('.')[0]}-auth-token`;
  } catch {
    return undefined;
  }
}
export const AUTH_STORAGE_KEY = defaultStorageKey(supabaseUrl ?? '');

export const supabase = createClient<Database>(supabaseUrl ?? '', supabaseAnonKey ?? '', {
  auth: {
    storage: AsyncStorage,
    storageKey: AUTH_STORAGE_KEY,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    // PKCE (not the implicit flow) is what native OAuth redirects need —
    // the redirect comes back as a `code` param this client exchanges
    // for a session, rather than tokens embedded in a URL fragment
    // (which native deep links don't reliably preserve anyway).
    flowType: 'pkce',
  },
});

/**
 * Supabase's own recommendation for React Native: only run the token
 * auto-refresh timer while the app is in the foreground, and restart it
 * (refreshing immediately if the token lapsed) when the app comes back.
 * Without this, a student who returns to the app after it sat in the
 * background can be left with an expired access token and a stalled
 * refresh loop.
 */
AppState.addEventListener('change', (state) => {
  if (state === 'active') supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});

/**
 * Reads the saved login straight from local storage, with NO network call.
 *
 * supabase.auth.getSession() refreshes an expired access token over the
 * network first. On a weak connection that can hang or fail even though the
 * student's login is perfectly valid. This lets the app start them signed in
 * anyway; Supabase keeps retrying the refresh in the background, and if the
 * login is genuinely dead it signs the student out then.
 */
export async function readPersistedSession(): Promise<Session | null> {
  if (!AUTH_STORAGE_KEY) return null;
  try {
    const raw = await AsyncStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.refresh_token && parsed?.access_token && parsed?.user?.id) return parsed as Session;
  } catch {
    /* unreadable → treat as no saved login */
  }
  return null;
}

export const AVATAR_BUCKET = 'avatars';

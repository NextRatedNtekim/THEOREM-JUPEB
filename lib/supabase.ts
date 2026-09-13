import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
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

/**
 * CHANGED: previously this only console.warn'd and then created a
 * client pointed at empty strings, so every auth call downstream
 * failed with a cryptic low-level Supabase error instead of a clear
 * "app misconfigured" message. This flag lets the app's root layout
 * show a dedicated config-error screen instead — see README section
 * "Remaining Setup" for wiring instructions. We deliberately do NOT
 * throw here: throwing at module scope would crash the whole bundle
 * (including screens that don't need auth) on any misconfiguration,
 * which is worse than a controlled error screen.
 */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

if (!isSupabaseConfigured) {
  console.error(
    '[supabase] Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_ANON_KEY. ' +
      'Copy .env.example to .env and fill in your project values. ' +
      'Auth calls will fail until this is fixed — check `isSupabaseConfigured` ' +
      'at your app root and render a config-error screen instead of the normal app.'
  );
}

export const supabase = createClient<Database>(supabaseUrl ?? '', supabaseAnonKey ?? '', {
  auth: {
    storage: AsyncStorage,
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

export const AVATAR_BUCKET = 'avatars';

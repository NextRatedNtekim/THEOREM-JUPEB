import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { GlassBackground } from '../components/ui/GlassBackground';
import { Colors } from '../constants/colors';
import { Typography } from '../constants/typography';
import { supabase } from '../lib/supabase';
import { checkProfileCompletion, routeForCompletion } from '../lib/session';

/**
 * NEW FILE. Lives at the ROOT (sibling to index.tsx, not nested
 * inside (auth)) because the deep link `theorem://auth-callback`
 * resolves to the path `/auth-callback` — Expo Router's route groups
 * in parentheses ((auth), (tabs)) never appear in the actual URL, so
 * a screen placed inside (auth) would never match this path.
 *
 * WHY THIS FILE EXISTS: a known Android + Expo Router + expo-web-browser
 * interaction where the OS sometimes hands the OAuth redirect back to
 * the app as a plain deep link, which Expo Router then tries to match
 * to a screen — instead of it being quietly caught by the pending
 * `WebBrowser.openAuthSessionAsync()` promise inside
 * `AuthContext.signInWithGoogle`. Without a real route registered
 * here, Router shows its default "Unmatched Route" screen and the
 * PKCE code is never exchanged. iOS is not affected by this — it was
 * fine before. See chat for the full diagnosis.
 *
 * `signInWithGoogle` still attempts its own exchange for the cases
 * where the promise DOES resolve cleanly (iOS, and some Android
 * cases). Both this screen and that function check for an
 * already-existing session before treating a failed exchange as a
 * real error, since a PKCE code is single-use — whichever path runs
 * first "wins" the race, and the other should back off gracefully
 * rather than show a false error.
 */
export default function AuthCallbackScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ code?: string; error?: string; error_description?: string }>();
  const [message, setMessage] = useState('Finishing sign-in…');
  const handled = useRef(false);

  useEffect(() => {
    // Guards against this effect re-running (e.g. a param object
    // identity change) and attempting to exchange the same code twice
    // within this screen's own lifetime.
    if (handled.current) return;
    handled.current = true;

    (async () => {
      if (params.error) {
        setMessage(params.error_description || 'Sign-in was cancelled or failed.');
        setTimeout(() => router.replace('/(auth)/welcome'), 1200);
        return;
      }

      const code = params.code;
      if (code && typeof code === 'string') {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          // Could mean the code is genuinely invalid/expired, OR that
          // AuthContext.signInWithGoogle's own promise-based path
          // already consumed it first. Only treat this as a real
          // failure if there's still no session either way.
          const { data } = await supabase.auth.getSession();
          if (!data.session) {
            setMessage('Sign-in link was invalid or expired. Please try again.');
            setTimeout(() => router.replace('/(auth)/welcome'), 1500);
            return;
          }
        }
      }

      const { data } = await supabase.auth.getUser();
      if (!data.user) {
        router.replace('/(auth)/welcome');
        return;
      }

      const result = await checkProfileCompletion(data.user.id);
      const route = routeForCompletion(result);
      if (!route) {
        // Signed in, but the profile lookup itself failed (e.g.
        // connection dropped right after auth). Land in the app
        // rather than force onboarding on what may be a returning,
        // fully-set-up user — see chat note on this judgment call.
        router.replace('/(tabs)');
        return;
      }
      router.replace(route);
    })();
  }, [params.code, params.error, params.error_description, router]);

  return (
    <View style={styles.root}>
      <GlassBackground variant="brand" />
      <View style={styles.center}>
        <ActivityIndicator color={Colors.primaryDark} />
        <Text style={styles.label}>{message}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  label: { ...Typography.bodySmall, color: Colors.textSecondary },
});

import {
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
  Manrope_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/manrope';
import { Stack, useRootNavigationState, useRouter, useSegments } from 'expo-router';
import * as ScreenCapture from 'expo-screen-capture';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { TheoremLoader } from '../components/ui/TheoremLoader';
import { DEV_SKIP_TO_TABS } from '../constants/devConfig';
import { AppProviders } from '../store/AppProviders';
import { useAuth } from '../store/AuthContext';

/** Top-level routes a signed-out user is allowed to be on. */
const PUBLIC_ROUTES = new Set(['index', 'onboarding', '(auth)', 'auth-callback']);

/**
 * Auth gate. Whenever the session ends — the student taps Sign out, the
 * session expires, or the CMS rejects the token — this sends them back to
 * the welcome screen from WHATEVER screen they were on.
 *
 * This is what makes sign-out actually work everywhere: before, signing
 * out only cleared the Supabase session and left the student sitting on a
 * signed-in screen with no data. Renders nothing.
 */
function AuthGate() {
  const { status } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const navigationState = useRootNavigationState();

  useEffect(() => {
    if (DEV_SKIP_TO_TABS) return;
    if (!navigationState?.key) return; // navigator not mounted yet
    if (status !== 'unauthenticated') return;
    const first = segments[0] as string | undefined;
    if (first && !PUBLIC_ROUTES.has(first)) {
      router.replace('/(auth)/welcome');
    }
  }, [status, segments, navigationState?.key, router]);

  return null;
}

/**
 * Screenshots and screen recording are blocked everywhere in the app, always.
 * There is deliberately no setting for it (it used to be an optional switch in
 * Privacy, off by default). On Android this sets FLAG_SECURE on the window:
 * screenshots fail, recordings and casts show black, and the app's preview in
 * the recent-apps list is blanked. Nothing in the app ever calls
 * allowScreenCaptureAsync, so it can't be turned off.
 */
const SCREEN_CAPTURE_KEY = 'theorem-app-wide';

export default function RootLayout() {
  useEffect(() => {
    ScreenCapture.preventScreenCaptureAsync(SCREEN_CAPTURE_KEY).catch(() => {});
  }, []);

  const [fontsLoaded, fontError] = useFonts({
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
    Manrope_800ExtraBold,
  });

  // Never block the app forever on a font that fails to load.
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (fontError) console.warn('[fonts] failed to load:', fontError);
  }, [fontError]);

  useEffect(() => {
    const t = setTimeout(() => setTimedOut(true), 4000);
    return () => clearTimeout(t);
  }, []);

  if (!fontsLoaded && !fontError && !timedOut) {
    return (
      <View style={styles.loading}>
        <TheoremLoader />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <AppProviders>
        <StatusBar style="dark" />
        <AuthGate />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
          <Stack.Screen name="(auth)" options={{ animation: 'fade' }} />
          <Stack.Screen name="combination" options={{ animation: 'fade' }} />
          <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
        </Stack>
      </AppProviders>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FAFAFA' },
});

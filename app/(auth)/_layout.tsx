import React from 'react';
import { Stack } from 'expo-router';

/**
 * Switched to email + password auth (confirmed): Log In / Sign Up /
 * Forgot Password are now the real flow, backed by Supabase Auth.
 * The old Email OTP screens are retired. Google stays visible on
 * welcome.tsx but isn't wired to a real OAuth provider yet — see
 * AuthContext.signInWithGoogle.
 *
 * CHANGED: added reset-password — the other half of the forgot-password
 * flow (catches the emailed link, lets the user set a new password).
 *
 * ACTION NEEDED: delete `(auth)/verify-otp.tsx` from the project.
 * It was never in this Stack.Screen list, but the file still exists,
 * still compiles, and its handleConfirm() accepts ANY input as a
 * valid code and routes straight into the app — a full OTP bypass if
 * anything else in the codebase still does
 * `router.push('/(auth)/verify-otp')`. It should be deleted, not just
 * left unregistered here.
 */
export default function AuthLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="welcome" />
      <Stack.Screen name="login" />
      <Stack.Screen name="signup" />
      <Stack.Screen name="forgot-password" />
      <Stack.Screen name="reset-password" />
    </Stack>
  );
}

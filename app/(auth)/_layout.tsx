import React from 'react';
import { Stack } from 'expo-router';

/**
 * Switched to email + password auth (confirmed): Log In / Sign Up /
 * Forgot Password are now the real flow, backed by Supabase Auth.
 * The old Email OTP screens are retired. Google stays visible on
 * welcome.tsx but isn't wired to a real OAuth provider yet — see
 * AuthContext.signInWithGoogle.
 */
export default function AuthLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="welcome" />
      <Stack.Screen name="login" />
      <Stack.Screen name="signup" />
      <Stack.Screen name="forgot-password" />
    </Stack>
  );
}

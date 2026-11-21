import React from 'react';
import { Stack } from 'expo-router';
import { ForceLightTheme } from '../../store/ThemeContext';

/**
 * Email + password auth and Google sign-in, backed by Supabase Auth.
 * `reset-password` is the deep-link target of the password-reset email
 * (theorem://reset-password?code=…) and was missing from this stack.
 */
export default function AuthLayout() {
  return (
    <ForceLightTheme>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="welcome" />
        <Stack.Screen name="login" />
        <Stack.Screen name="signup" />
        <Stack.Screen name="forgot-password" />
        <Stack.Screen name="reset-password" />
      </Stack>
    </ForceLightTheme>
  );
}

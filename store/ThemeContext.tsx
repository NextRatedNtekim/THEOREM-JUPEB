import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GlassColors, GlassColorsDark } from '../constants/glass-colors';

export type ThemePreference = 'light' | 'dark' | 'system';
export type ColorScheme = 'light' | 'dark';

const STORAGE_KEY = 'theorem:theme-preference';

type ThemeContextValue = {
  preference: ThemePreference;
  scheme: ColorScheme;
  colors: Record<keyof typeof GlassColors, string>;
  setPreference: (pref: ThemePreference) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

/**
 * Device-level display preference (like iOS's own Light/Dark/System
 * setting) — stored locally with AsyncStorage, not in the Supabase
 * profile. It's a per-device rendering choice, not user data that
 * needs to sync or that another device's session would need to know.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>('system');

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((stored) => {
      if (stored === 'light' || stored === 'dark' || stored === 'system') {
        setPreferenceState(stored);
      }
    });
  }, []);

  const setPreference = useCallback((pref: ThemePreference) => {
    setPreferenceState(pref);
    AsyncStorage.setItem(STORAGE_KEY, pref).catch(() => {
      // Non-fatal — the in-memory preference still applies for this
      // session even if persisting it fails.
    });
  }, []);

  const scheme: ColorScheme = preference === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : preference;
  const colors = scheme === 'dark' ? GlassColorsDark : GlassColors;

  const value = useMemo<ThemeContextValue>(
    () => ({ preference, scheme, colors, setPreference }),
    [preference, scheme, colors, setPreference]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}

const LIGHT_ONLY: ThemeContextValue = {
  preference: 'light',
  scheme: 'light',
  colors: GlassColors,
  setPreference: () => {},
};

/**
 * Pins everything inside it to the light theme, whatever the device or the
 * student's saved preference says. Used for the sign-in screens, which are
 * designed light-only (dark text on light fields): without this, dark mode
 * gave the input fields a dark fill while their text stayed dark.
 */
export function ForceLightTheme({ children }: { children: React.ReactNode }) {
  return <ThemeContext.Provider value={LIGHT_ONLY}>{children}</ThemeContext.Provider>;
}

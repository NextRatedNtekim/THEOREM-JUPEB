import React, { useEffect, useRef, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { AuthHeader } from '../../components/ui/AuthHeader';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { TextField } from '../../components/ui/TextField';
import { PasswordField } from '../../components/ui/PasswordField';
import { PrimaryButton } from '../../components/ui/PrimaryButton';
import { Colors } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { Layout, Spacing } from '../../constants/spacing';
import { useAuth } from '../../store/AuthContext';
import { checkProfileCompletion, routeForCompletion } from '../../lib/session';
import { isValidEmail } from '../../lib/validation';
import { supabase } from '../../lib/supabase';
import { SocialButton } from '../../components/ui/SocialButton';

export default function LoginScreen() {
  const router = useRouter();
  const { signInWithEmail, signInWithGoogle } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  // CHANGED: seconds remaining while signInWithEmail has us in a
  // client-side lockout (see AuthContext's MAX_LOGIN_ATTEMPTS). Ticks
  // down locally so the button stays visibly disabled without
  // spamming the auth call itself while locked.
  const [lockedSeconds, setLockedSeconds] = useState(0);
  const lockTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (lockTimer.current) clearInterval(lockTimer.current);
    };
  }, []);

  const startLockCountdown = (seconds: number) => {
    setLockedSeconds(seconds);
    if (lockTimer.current) clearInterval(lockTimer.current);
    lockTimer.current = setInterval(() => {
      setLockedSeconds((s) => {
        if (s <= 1) {
          if (lockTimer.current) clearInterval(lockTimer.current);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
  };

  /**
   * CHANGED: routes based on checkProfileCompletion's tri-state result
   * instead of the old boolean isProfileComplete(). A lookup failure
   * (e.g. connection dropped right after login) now shows a clear
   * message instead of silently — and incorrectly — sending a
   * returning user back into onboarding.
   */
  const routeAfterAuth = async (userId: string) => {
    const result = await checkProfileCompletion(userId);
    const route = routeForCompletion(result);
    if (!route) {
      setFormError(
        "You're signed in, but we couldn't load your profile. Check your connection and try again."
      );
      return;
    }
    router.replace(route);
  };

  const handleLogin = async () => {
    if (loading || lockedSeconds > 0) return;
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setFormError('Enter your email and password.');
      return;
    }
    if (!isValidEmail(trimmedEmail)) {
      setFormError('Enter a valid email address.');
      return;
    }
    setLoading(true);
    setFormError(null);
    const { error, code, retryAfterSeconds } = await signInWithEmail(trimmedEmail, password);
    if (error) {
      setFormError(error);
      setLoading(false);
      if (code === 'rate_limited' && retryAfterSeconds) {
        startLockCountdown(retryAfterSeconds);
      }
      return;
    }
    const { data } = await supabase.auth.getUser();
    setLoading(false);
    if (!data.user) {
      setFormError('Signed in, but something went wrong loading your account. Please try again.');
      return;
    }
    await routeAfterAuth(data.user.id);
  };

  const handleGoogle = async () => {
    if (loading || lockedSeconds > 0) return;
    setLoading(true);
    setFormError(null);
    const { error } = await signInWithGoogle();
    if (error) {
      setFormError(error);
      setLoading(false);
      return;
    }
    const { data } = await supabase.auth.getUser();
    if (!data.user) {
      setLoading(false); // user cancelled the Google screen
      return;
    }
    setLoading(false);
    await routeAfterAuth(data.user.id);
  };

  const isDisabled = loading || lockedSeconds > 0;

  return (
    <View style={styles.root}>
      <GlassBackground variant="brand" />
      <AuthHeader title="Log In" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <TextField
          label="Email"
          placeholder="Text your email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <PasswordField label="Password" value={password} onChangeText={setPassword} />

        <View style={styles.rowBetween}>
          <View />
          <Pressable onPress={() => router.push('/(auth)/forgot-password')}>
            <Text style={styles.link}>Forgot password?</Text>
          </Pressable>
        </View>

        {formError ? <Text style={styles.errorText}>{formError}</Text> : null}
        {lockedSeconds > 0 ? (
          <Text style={styles.errorText}>Try again in {lockedSeconds}s.</Text>
        ) : null}

        <PrimaryButton
          label="Log In"
          onPress={handleLogin}
          loading={loading}
          disabled={isDisabled}
          style={{ marginTop: Spacing.sm }}
        />

        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>Or</Text>
          <View style={styles.dividerLine} />
        </View>

        <SocialButton provider="google" label="Continue with Google" onPress={handleGoogle} />

        <Pressable style={styles.registerRow} onPress={() => router.replace('/(auth)/signup')}>
          <Text style={styles.registerText}>
            Don't have an account? <Text style={styles.link}>Register</Text>
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Layout.screenPadding },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  link: { color: Colors.primaryDark, fontWeight: '600' },
  errorText: { ...Typography.bodySmall, color: Colors.error, marginBottom: Spacing.sm },
  dividerRow: { flexDirection: 'row', alignItems: 'center', marginVertical: Spacing.lg },
  dividerLine: { flex: 1, height: 1, backgroundColor: Colors.border },
  dividerText: { ...Typography.bodySmall, color: Colors.textSecondary, marginHorizontal: Spacing.md },
  registerRow: { alignItems: 'center', marginTop: Spacing.lg },
  registerText: { ...Typography.bodySmall, color: Colors.textSecondary },
});

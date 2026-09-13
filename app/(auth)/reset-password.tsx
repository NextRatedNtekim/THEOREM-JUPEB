import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { AuthHeader } from '../../components/ui/AuthHeader';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { PasswordField } from '../../components/ui/PasswordField';
import { PrimaryButton } from '../../components/ui/PrimaryButton';
import { Colors } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { Layout, Spacing } from '../../constants/spacing';
import { useAuth } from '../../store/AuthContext';
import { supabase } from '../../lib/supabase';
import { isStrongEnoughPassword, passwordRequirementsMessage } from '../../lib/validation';

/**
 * NEW SCREEN — closes a gap that existed even before this pass:
 * forgot-password.tsx could send a reset email, but nothing in the
 * app could actually catch that link and let the user set a new
 * password. This is the missing other half of that flow.
 *
 * Because `detectSessionInUrl: false` is set in lib/supabase.ts (there's
 * no browser URL to auto-inspect on native), the reset link's `code`
 * param has to be exchanged for a session manually here — the exact
 * same pattern AuthContext.signInWithGoogle already uses for the
 * OAuth redirect.
 *
 * ASSUMPTION FLAGGED: this assumes your expo-router linking config
 * maps the deep link `theorem://reset-password?code=...` to this
 * screen with `code` available via useLocalSearchParams(). If your
 * app.json / linking setup differs, the param may need to be pulled
 * from the raw URL instead (e.g. via `Linking.useURL()` +
 * `Linking.parse()`) — flagging this since I don't have your router
 * config to confirm against.
 */
type ScreenState = 'verifying' | 'ready' | 'invalid-link' | 'success';

export default function ResetPasswordScreen() {
  const router = useRouter();
  const { updatePassword, signOut } = useAuth();
  const params = useLocalSearchParams<{ code?: string }>();
  const [state, setState] = useState<ScreenState>('verifying');
  const [linkError, setLinkError] = useState<string | null>(null);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function exchange() {
      const code = params.code;
      if (!code || typeof code !== 'string') {
        if (!cancelled) {
          setLinkError('This reset link is missing required information.');
          setState('invalid-link');
        }
        return;
      }
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (cancelled) return;
      if (error) {
        setLinkError('This reset link is invalid or has expired. Request a new one.');
        setState('invalid-link');
        return;
      }
      setState('ready');
    }

    exchange();
    return () => {
      cancelled = true;
    };
  }, [params.code]);

  const passwordsMismatch = confirmPassword.length > 0 && confirmPassword !== password;

  const handleSubmit = async () => {
    if (loading) return;
    if (!password) {
      setFormError('Enter a new password.');
      return;
    }
    if (!isStrongEnoughPassword(password)) {
      setFormError(passwordRequirementsMessage());
      return;
    }
    if (passwordsMismatch) {
      setFormError('Passwords do not match.');
      return;
    }
    setLoading(true);
    setFormError(null);
    const { error } = await updatePassword(password);
    setLoading(false);
    if (error) {
      setFormError(error);
      return;
    }
    setState('success');
  };

  const handleContinueToLogin = async () => {
    // The exchanged code created a session scoped to completing this
    // reset — sign it out explicitly so the user re-enters through the
    // normal login flow with their new password, rather than landing
    // mid-app on a session nothing else in the auth flow expects.
    await signOut();
    router.replace('/(auth)/login');
  };

  if (state === 'verifying') {
    return (
      <View style={styles.root}>
        <GlassBackground variant="brand" />
        <AuthHeader title="Reset Password" />
        <View style={styles.centered}>
          <ActivityIndicator color={Colors.primaryDark} />
          <Text style={styles.helper}>Verifying your reset link…</Text>
        </View>
      </View>
    );
  }

  if (state === 'invalid-link') {
    return (
      <View style={styles.root}>
        <GlassBackground variant="brand" />
        <AuthHeader title="Reset Password" />
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.errorText}>{linkError}</Text>
          <PrimaryButton
            label="Back to Forgot Password"
            onPress={() => router.replace('/(auth)/forgot-password')}
            style={{ marginTop: Spacing.sm }}
          />
        </ScrollView>
      </View>
    );
  }

  if (state === 'success') {
    return (
      <View style={styles.root}>
        <GlassBackground variant="brand" />
        <AuthHeader title="Password Updated" />
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.successText}>
            Your password has been updated. Please log in with your new password.
          </Text>
          <PrimaryButton label="Go to Log In" onPress={handleContinueToLogin} style={{ marginTop: Spacing.sm }} />
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <GlassBackground variant="brand" />
      <AuthHeader title="Reset Password" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.helper}>Enter a new password for your account.</Text>
        <PasswordField label="New password" value={password} onChangeText={setPassword} />
        <PasswordField
          label="Confirm new password"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          error={passwordsMismatch ? 'Passwords do not match' : undefined}
        />
        {formError ? <Text style={styles.errorText}>{formError}</Text> : null}
        <PrimaryButton
          label="Update Password"
          onPress={handleSubmit}
          loading={loading}
          style={{ marginTop: Spacing.sm }}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Layout.screenPadding },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.sm },
  helper: { ...Typography.body, color: Colors.textSecondary, marginBottom: Spacing.lg },
  errorText: { ...Typography.bodySmall, color: Colors.error, marginBottom: Spacing.sm },
  successText: { ...Typography.bodySmall, color: Colors.success, marginBottom: Spacing.sm },
});

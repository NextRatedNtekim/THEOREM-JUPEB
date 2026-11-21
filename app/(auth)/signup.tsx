import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { AuthHeader } from '../../components/ui/AuthHeader';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { TextField } from '../../components/ui/TextField';
import { PasswordField } from '../../components/ui/PasswordField';
import { PrimaryButton } from '../../components/ui/PrimaryButton';
import { SocialButton } from '../../components/ui/SocialButton';
import { Colors } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { Layout, Spacing } from '../../constants/spacing';
import { useAuth } from '../../store/AuthContext';
import { getLocalUserId, isProfileComplete } from '../../lib/session';
import { MIN_PASSWORD_LENGTH, passwordProblem } from '../../lib/validation';

export default function SignUpScreen() {
  const router = useRouter();
  const { signUpWithEmail, signInWithGoogle } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const passwordsMismatch = confirmPassword.length > 0 && confirmPassword !== password;

  const handleSignUp = async () => {
    if (loading) return;
    if (!email.trim() || !password) {
      setFormError('Enter an email and password.');
      return;
    }
    const problem = passwordProblem(password);
    if (problem) {
      setFormError(problem);
      return;
    }
    if (passwordsMismatch) {
      setFormError('Passwords do not match.');
      return;
    }
    setLoading(true);
    setFormError(null);
    setNotice(null);
    const { error, needsEmailConfirmation } = await signUpWithEmail(email.trim(), password);
    setLoading(false);
    if (error) {
      setFormError(error);
      return;
    }
    if (needsEmailConfirmation) {
      // Depends on the Supabase project's "Confirm email" auth setting —
      // see Remaining Setup. No session exists yet, so there's nothing
      // to route into; send the user back to log in once confirmed.
      setNotice('Check your email to confirm your account, then log in.');
      return;
    }
    // A fresh signup always has an empty combination profile — the
    // `on_auth_user_created` DB trigger creates the row, but it can
    // never already have a track/university/subjects, so we can skip
    // straight to the combination flow without checking.
    router.replace('/combination/track');
  };

  const handleGoogle = async () => {
    if (loading) return;
    setLoading(true);
    setFormError(null);
    const { error } = await signInWithGoogle();
    if (error) {
      setFormError(error);
      setLoading(false);
      return;
    }
    const userId = await getLocalUserId();
    if (!userId) {
      setLoading(false); // user cancelled the Google screen
      return;
    }
    // Unlike email signup, a Google sign-in can belong to a RETURNING
    // user (they signed up with Google before) — so this has to check
    // completeness rather than assume a fresh combination flow.
    const complete = await isProfileComplete(userId);
    setLoading(false);
    router.replace(complete ? '/(tabs)' : '/combination/track');
  };

  return (
    <View style={styles.root}>
      <GlassBackground variant="brand" />
      <AuthHeader title="Sign Up" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <TextField
          label="Email"
          placeholder="Text your email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <PasswordField
          label="Password"
          value={password}
          onChangeText={setPassword}
          hint={`At least ${MIN_PASSWORD_LENGTH} characters, with a letter and a number.`}
        />
        <PasswordField
          label="Confirm password"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          error={passwordsMismatch ? 'Passwords do not match' : undefined}
        />

        {formError ? <Text style={styles.errorText}>{formError}</Text> : null}
        {notice ? <Text style={styles.noticeText}>{notice}</Text> : null}

        <PrimaryButton label="Sign Up" onPress={handleSignUp} loading={loading} style={{ marginTop: Spacing.sm }} />

        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>Or</Text>
          <View style={styles.dividerLine} />
        </View>

        <SocialButton provider="google" label="Continue with Google" onPress={handleGoogle} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Layout.screenPadding },
  errorText: { ...Typography.bodySmall, color: Colors.error, marginBottom: Spacing.sm },
  noticeText: { ...Typography.bodySmall, color: Colors.success, marginBottom: Spacing.sm },
  dividerRow: { flexDirection: 'row', alignItems: 'center', marginVertical: Spacing.lg },
  dividerLine: { flex: 1, height: 1, backgroundColor: Colors.border },
  dividerText: { ...Typography.bodySmall, color: Colors.textSecondary, marginHorizontal: Spacing.md },
});

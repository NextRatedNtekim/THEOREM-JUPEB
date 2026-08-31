import React, { useState } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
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

/**
 * Matches 05_Sign Up.png.
 *
 * NOTE: the source design's submit button is labeled "Log In" on the
 * Sign Up screen — almost certainly a copy/paste mistake. Rendered
 * here as "Sign Up" pending confirmation (flagged in chat).
 *
 * BLOCKED: same auth-scope question as Log In — PRD only specifies
 * Google Auth + Email OTP, not email/password registration. Submit
 * handler is a MOCK.
 */
export default function SignUpScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const passwordsMismatch =
    confirmPassword.length > 0 && confirmPassword !== password;

  const handleSignUp = () => {
    // MOCK — no backend wired yet; email/password registration itself
    // is pending PRD confirmation (see header note above).
    console.log('MOCK signup', { email });
    router.push('/(auth)/verify-otp');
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
        <PasswordField label="Password" value={password} onChangeText={setPassword} />
        <PasswordField
          label="Confirm password"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          error={passwordsMismatch ? 'Passwords do not match' : undefined}
        />

        <PrimaryButton label="Sign Up" onPress={handleSignUp} style={{ marginTop: Spacing.sm }} />

        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
        </View>

        <SocialButton provider="google" label="Continue with Google" onPress={() => {}} />
        <View style={{ height: Spacing.md }} />
        <SocialButton provider="facebook" label="Continue with Facebook" onPress={() => {}} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Layout.screenPadding },
  dividerRow: { marginVertical: Spacing.lg, height: 1, backgroundColor: Colors.border },
  dividerLine: { flex: 1, height: 1, backgroundColor: Colors.border },
});

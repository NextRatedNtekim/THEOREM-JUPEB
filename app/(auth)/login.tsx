import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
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
import { useStudentProfile } from '../../store/StudentProfileContext';

/**
 * Matches 04_Log In.png.
 *
 * BLOCKED: PRD section 7 lists only Google Auth + Email OTP as
 * supported sign-in methods — no mention of an email/password flow
 * with "Remember me". This screen is built to match the provided
 * design pixel-for-pixel, but the Log In button below is a MOCK
 * (logs to console / navigates nowhere real) until it's confirmed
 * whether email+password login is actually in scope for V1.
 */
export default function LoginScreen() {
  const router = useRouter();
  const { isComplete } = useStudentProfile();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

  const handleLogin = () => {
    // MOCK — no backend wired yet, and email/password auth itself is
    // pending PRD confirmation (see header note above). Returning
    // users with a completed combination skip straight to the app;
    // anyone else goes through track -> university -> subjects.
    console.log('MOCK login', { email, rememberMe });
    router.replace(isComplete ? '/(tabs)' : '/combination/track');
  };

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
          <Pressable style={styles.rememberRow} onPress={() => setRememberMe((v) => !v)}>
            <View style={[styles.checkbox, rememberMe && styles.checkboxChecked]} />
            <Text style={styles.rememberText}>Remember me</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/(auth)/forgot-password')}>
            <Text style={styles.link}>Forgot password?</Text>
          </Pressable>
        </View>

        <PrimaryButton label="Log In" onPress={handleLogin} style={{ marginTop: Spacing.lg }} />

        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>Or</Text>
          <View style={styles.dividerLine} />
        </View>

        <SocialButton provider="google" label="Continue with Google" onPress={() => {}} />
        <View style={{ height: Spacing.md }} />
        <SocialButton provider="facebook" label="Continue with Facebook" onPress={() => {}} />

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
  rememberRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  checkboxChecked: { backgroundColor: Colors.primaryLight, borderColor: Colors.primaryLight },
  rememberText: { ...Typography.bodySmall, color: Colors.textSecondary },
  link: { color: Colors.primaryDark, fontWeight: '600' },
  dividerRow: { flexDirection: 'row', alignItems: 'center', marginVertical: Spacing.lg },
  dividerLine: { flex: 1, height: 1, backgroundColor: Colors.border },
  dividerText: { ...Typography.bodySmall, color: Colors.textSecondary, marginHorizontal: Spacing.md },
  registerRow: { alignItems: 'center', marginTop: Spacing.lg },
  registerText: { ...Typography.bodySmall, color: Colors.textSecondary },
});

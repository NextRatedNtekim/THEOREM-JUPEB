import React, { useState } from 'react';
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
import { getLocalUserId, isProfileComplete } from '../../lib/session';
import { SocialButton } from '../../components/ui/SocialButton';

export default function LoginScreen() {
  const router = useRouter();
  const { signInWithEmail, signInWithGoogle } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleLogin = async () => {
    if (loading) return;
    if (!email.trim() || !password) {
      setFormError('Enter your email and password.');
      return;
    }
    setLoading(true);
    setFormError(null);
    const { error } = await signInWithEmail(email.trim(), password);
    if (error) {
      setFormError(error);
      setLoading(false);
      return;
    }
    // Local session read, not a network call: a dropped request here used to
    // make an existing student look "new" and sent them into combination setup.
    const userId = await getLocalUserId();
    if (!userId) {
      setFormError('You are signed in, but the app could not load your account. Please try again.');
      setLoading(false);
      return;
    }
    const complete = await isProfileComplete(userId);
    setLoading(false);
    router.replace(complete ? '/(tabs)' : '/combination/track');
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
    const complete = await isProfileComplete(userId);
    setLoading(false);
    router.replace(complete ? '/(tabs)' : '/combination/track');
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
          <View />
          <Pressable onPress={() => router.push('/(auth)/forgot-password')}>
            <Text style={styles.link}>Forgot password?</Text>
          </Pressable>
        </View>

        {formError ? <Text style={styles.errorText}>{formError}</Text> : null}

        <PrimaryButton label="Log In" onPress={handleLogin} loading={loading} style={{ marginTop: Spacing.sm }} />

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

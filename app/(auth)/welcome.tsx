import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { SocialButton } from '../../components/ui/SocialButton';
import { TheoremMark } from '../../components/ui/TheoremMark';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { Colors } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { Layout, Spacing } from '../../constants/spacing';
import { useAuth } from '../../store/AuthContext';

/**
 * Auth scope: email + password via Supabase Auth (confirmed). The
 * Google button is kept visible for continuity with the design, but
 * real Google OAuth isn't wired up yet — see AuthContext.signInWithGoogle.
 */
export default function AuthWelcomeScreen() {
  const router = useRouter();
  const { signInWithGoogle } = useAuth();

  return (
    <View style={styles.root}>
      <GlassBackground variant="brand" />
      <View style={styles.brand}>
        <TheoremMark size={80} variant="green" />
        <Text style={styles.wordmark}>THEOREM</Text>
      </View>

      <View style={styles.actions}>
        <SocialButton provider="google" label="Continue with Google" onPress={signInWithGoogle} />
        <View style={{ height: Spacing.md }} />
        <SocialButton provider="email" label="Continue with Email" onPress={() => router.push('/(auth)/login')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background, paddingHorizontal: Layout.screenPadding },
  brand: { alignItems: 'center', marginTop: 140, marginBottom: Spacing.xxl },
  wordmark: { ...Typography.h2, color: Colors.primaryLight, marginTop: Spacing.sm },
  actions: { flex: 1 },
});

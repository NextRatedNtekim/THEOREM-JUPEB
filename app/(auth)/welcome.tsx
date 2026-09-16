import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { SocialButton } from '../../components/ui/SocialButton';
import { TheoremMark } from '../../components/ui/TheoremMark';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { Colors } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { Layout, Spacing } from '../../constants/spacing';
import { useAuth } from '../../store/AuthContext';
import { isProfileComplete } from '../../lib/session';
import { supabase } from '../../lib/supabase';

/** Auth scope: email + password, and Google OAuth — both real (see AuthContext). */
export default function AuthWelcomeScreen() {
  const router = useRouter();
  const { signInWithGoogle } = useAuth();
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);

  const handleGoogle = async () => {
    if (googleLoading) return;
    setGoogleLoading(true);
    setGoogleError(null);
    const { error } = await signInWithGoogle();
    if (error) {
      setGoogleError(error);
      setGoogleLoading(false);
      return;
    }
    const { data } = await supabase.auth.getUser();
    if (!data.user) {
      // User cancelled the Google screen — stay put, nothing to route to.
      setGoogleLoading(false);
      return;
    }
    const complete = await isProfileComplete(data.user.id);
    setGoogleLoading(false);
    router.replace(complete ? '/(tabs)' : '/combination/track');
  };

  return (
    <View style={styles.root}>
      <GlassBackground variant="brand" />
      <View style={styles.brand}>
        <TheoremMark size={80} variant="green" />
        <Text style={styles.wordmark}>THEOREM</Text>
      </View>

      <View style={styles.actions}>
        <SocialButton provider="google" label={googleLoading ? 'Signing in…' : 'Continue with Google'} onPress={handleGoogle} />
        {googleError ? <Text style={styles.errorText}>{googleError}</Text> : null}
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
  errorText: { ...Typography.bodySmall, color: Colors.error, marginTop: Spacing.sm, textAlign: 'center' },
});

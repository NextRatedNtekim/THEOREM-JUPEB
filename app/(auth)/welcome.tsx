import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { PrimaryButton } from '../../components/ui/PrimaryButton';
import { SecondaryButton } from '../../components/ui/SecondaryButton';
import { SocialButton } from '../../components/ui/SocialButton';
import { TheoremMark } from '../../components/ui/TheoremMark';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { Colors } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { Layout, Spacing } from '../../constants/spacing';

/**
 * Matches "Sign Up.png" (the Log In / Sign Up chooser).
 * Liquid Glass treatment applied app-wide (confirmed): ambient brand-
 * green blobs behind the content, Manrope type. Palette stays the
 * green brand palette established for this flow, not the lime palette
 * used on Home/Library.
 *
 * NOTE: the wordmark under the logo in that mockup reads "THEORM"
 * (missing the second E) — flagged in chat as a likely typo vs the
 * "THEOREM" wordmark used on 02_Splash Screen. Rendered here as
 * "THEOREM" pending confirmation.
 */
export default function AuthWelcomeScreen() {
  const router = useRouter();

  return (
    <View style={styles.root}>
      <GlassBackground variant="brand" />
      <View style={styles.brand}>
        <TheoremMark size={80} variant="green" />
        <Text style={styles.wordmark}>THEOREM</Text>
      </View>

      <View style={styles.actions}>
        <PrimaryButton label="Log In" onPress={() => router.push('/(auth)/login')} />
        <SecondaryButton
          label="Sign Up"
          onPress={() => router.push('/(auth)/signup')}
          style={{ marginTop: Spacing.md }}
        />

        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>Or</Text>
          <View style={styles.dividerLine} />
        </View>

        {/*
          PRD (section 7) specifies only Google Authentication and Email
          OTP as supported sign-in methods — Facebook is not mentioned
          anywhere in the PRD. Google is wired to a TODO stub; Facebook
          is rendered to match the design but intentionally left
          disabled pending confirmation (see PRD/UI mismatch in chat).
        */}
        <SocialButton
          provider="google"
          label="Continue with Google"
          onPress={() => {
            // TODO: wire real Google auth (expo-auth-session / Google Sign-In)
          }}
        />
        <View style={{ height: Spacing.md }} />
        <SocialButton
          provider="facebook"
          label="Continue with Facebook"
          onPress={() => {
            // BLOCKED: not in PRD scope — confirm before wiring up.
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingHorizontal: Layout.screenPadding,
  },
  brand: {
    alignItems: 'center',
    marginTop: 120,
    marginBottom: Spacing.xxl,
  },
  wordmark: {
    ...Typography.h2,
    color: Colors.primaryLight,
    marginTop: Spacing.sm,
  },
  actions: { flex: 1 },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: Spacing.lg,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: Colors.border },
  dividerText: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    marginHorizontal: Spacing.md,
  },
});

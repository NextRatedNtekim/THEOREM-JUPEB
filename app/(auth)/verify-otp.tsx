import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { AuthHeader } from '../../components/ui/AuthHeader';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { OtpInput } from '../../components/ui/OtpInput';
import { PrimaryButton } from '../../components/ui/PrimaryButton';
import { Colors } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { Layout, Spacing } from '../../constants/spacing';

const RESEND_SECONDS = 57;

/**
 * Matches 07_Verify OTP.png.
 *
 * NOTE: the source design says the code "has been sent to your email"
 * in the helper text, then "A code has been sent to your phone" lower
 * on the same screen — an inconsistency, flagged in chat. Copy below
 * uses "email" throughout since that matches Email OTP in the PRD;
 * update if SMS OTP is actually intended.
 */
export default function VerifyOtpScreen() {
  const router = useRouter();
  const [code, setCode] = useState<string[]>(Array(6).fill(''));
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [secondsLeft]);

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  const handleConfirm = () => {
    // MOCK — no backend wired yet. First-time signup always goes into
    // the combination setup (track -> university -> subjects) next.
    console.log('MOCK verify otp', code.join(''));
    router.replace('/combination/track');
  };

  return (
    <View style={styles.root}>
      <GlassBackground variant="brand" />
      <AuthHeader title="Verify OTP" />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.helper}>
          Enter your OTP which has been sent to your email and completely verify your account.
        </Text>

        <OtpInput value={code} onChange={setCode} />

        <Text style={styles.sentText}>A code has been sent to your email</Text>
        <Text style={styles.resendTimer}>
          {secondsLeft > 0 ? (
            `Resend in ${mm}:${ss}`
          ) : (
            <Pressable onPress={() => setSecondsLeft(RESEND_SECONDS)}>
              <Text style={styles.resendLink}>Resend code</Text>
            </Pressable>
          )}
        </Text>

        <PrimaryButton label="Confirm" onPress={handleConfirm} style={{ marginTop: Spacing.lg }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Layout.screenPadding },
  helper: { ...Typography.body, color: Colors.textSecondary, marginBottom: Spacing.lg },
  sentText: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: Spacing.sm,
  },
  resendTimer: {
    ...Typography.label,
    color: Colors.textPrimary,
    textAlign: 'center',
    fontWeight: '700',
    marginTop: Spacing.xs,
  },
  resendLink: { color: Colors.primaryDark },
});

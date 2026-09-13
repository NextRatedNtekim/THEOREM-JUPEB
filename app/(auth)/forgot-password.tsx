import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { AuthHeader } from '../../components/ui/AuthHeader';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { TextField } from '../../components/ui/TextField';
import { PrimaryButton } from '../../components/ui/PrimaryButton';
import { Colors } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { Layout, Spacing } from '../../constants/spacing';
import { useAuth } from '../../store/AuthContext';
import { isValidEmail } from '../../lib/validation';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { sendPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleConfirm = async () => {
    if (loading) return;
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setFormError('Enter your email.');
      return;
    }
    if (!isValidEmail(trimmedEmail)) {
      setFormError('Enter a valid email address.');
      return;
    }
    setLoading(true);
    setFormError(null);
    // CHANGED: sendPasswordReset now enforces its own minimum interval
    // between requests (see AuthContext) and returns a clear message
    // if this is called again too soon — that message is shown as-is
    // here rather than treated as a hard failure, since `sent` should
    // NOT flip to true in that case (nothing new was actually sent).
    const { error } = await sendPasswordReset(trimmedEmail);
    setLoading(false);
    if (error) {
      setFormError(error);
      return;
    }
    setSent(true);
  };

  return (
    <View style={styles.root}>
      <GlassBackground variant="brand" />
      <AuthHeader title="Forgot Password" />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.helper}>
          Enter the email associated with your account and we'll send a link to reset your
          password.
        </Text>
        <TextField
          label="Email"
          placeholder="Text your email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          editable={!sent}
        />
        {formError ? <Text style={styles.errorText}>{formError}</Text> : null}
        {sent ? (
          <Text style={styles.successText}>Check your email for a link to reset your password.</Text>
        ) : (
          <PrimaryButton label="Confirm" onPress={handleConfirm} loading={loading} style={{ marginTop: Spacing.sm }} />
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Layout.screenPadding },
  helper: {
    ...Typography.body,
    color: Colors.textSecondary,
    marginBottom: Spacing.lg,
  },
  errorText: { ...Typography.bodySmall, color: Colors.error, marginBottom: Spacing.sm },
  successText: { ...Typography.bodySmall, color: Colors.success, marginTop: Spacing.sm },
});

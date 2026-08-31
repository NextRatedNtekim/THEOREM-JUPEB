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

/** Matches 06_Forgot Password.png. */
export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');

  const handleConfirm = () => {
    // MOCK — see BLOCKED note on login.tsx re: password-based auth scope.
    console.log('MOCK forgot-password request', { email });
    router.push('/(auth)/verify-otp');
  };

  return (
    <View style={styles.root}>
      <GlassBackground variant="brand" />
      <AuthHeader title="Forgot Password" />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.helper}>
          Enter the email associated with your account and we'll send an email with code to
          reset your password
        </Text>
        <TextField
          label="Email"
          placeholder="Text your email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <PrimaryButton label="Confirm" onPress={handleConfirm} style={{ marginTop: Spacing.sm }} />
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
});

import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet } from 'react-native';
import { Colors } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { Spacing } from '../../constants/spacing';
import { GlassSurface } from './GlassSurface';

type Props = {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  error?: string;
  /** Quiet helper text shown under the field while there is no error. */
  hint?: string;
  placeholder?: string;
};

export function PasswordField({ label, value, onChangeText, error, hint, placeholder }: Props) {
  const [visible, setVisible] = useState(false);

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <GlassSurface borderRadius={12} intensity={20}>
        <View style={styles.inputRow}>
          <TextInput
            value={value}
            onChangeText={onChangeText}
            secureTextEntry={!visible}
            placeholder={placeholder ?? 'Text your password'}
            placeholderTextColor={Colors.placeholder}
            style={styles.input}
            autoCapitalize="none"
            autoCorrect={false}
            spellCheck={false}
          />
          <Pressable onPress={() => setVisible((v) => !v)} hitSlop={10}>
            <Text style={styles.toggle}>{visible ? 'Hide' : 'Show'}</Text>
          </Pressable>
        </View>
      </GlassSurface>
      {error ? <Text style={styles.errorText}>{error}</Text> : hint ? <Text style={styles.hintText}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: Spacing.md },
  label: {
    ...Typography.label,
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
  },
  inputRow: {
    height: 52,
    paddingHorizontal: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    ...Typography.body,
    color: Colors.textPrimary,
  },
  toggle: {
    ...Typography.bodySmall,
    color: Colors.primaryDark,
  },
  hintText: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
  },
  errorText: {
    ...Typography.caption,
    color: Colors.error,
    marginTop: Spacing.xs,
  },
});

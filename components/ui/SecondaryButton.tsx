import React from 'react';
import { Pressable, Text, StyleSheet, ViewStyle } from 'react-native';
import { Colors } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { GlassSurface } from './GlassSurface';

type Props = {
  label: string;
  onPress: () => void;
  style?: ViewStyle;
};

/** Outlined glass pill button — used for "Sign Up" on the auth landing screen. */
export function SecondaryButton({ label, onPress, style }: Props) {
  return (
    <GlassSurface borderRadius={999} intensity={20} style={style}>
      <Pressable onPress={onPress} style={({ pressed }) => [styles.container, { opacity: pressed ? 0.7 : 1 }]}>
        <Text style={styles.label}>{label}</Text>
      </Pressable>
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    color: Colors.primaryDark,
    ...Typography.button,
  },
});

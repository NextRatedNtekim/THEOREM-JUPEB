import React from 'react';
import { View, Image, StyleSheet, ViewStyle } from 'react-native';
import { Logo } from '../../constants/assets';
import { Colors } from '../../constants/colors';

type Props = {
  size?: number;
  variant?: 'green' | 'white';
  style?: ViewStyle;
};

/**
 * Renders the THEOREM tree mark from the centralized asset registry.
 * Falls back to a simple placeholder shape until Logo.mark /
 * Logo.markWhite are uncommented in constants/assets.ts, so every
 * screen that uses this component "just works" the moment the real
 * asset is dropped in — nothing else needs to change.
 */
export function TheoremMark({ size = 64, variant = 'green', style }: Props) {
  const source = variant === 'white' ? (Logo as any).markWhite : (Logo as any).mark;

  if (source) {
    return (
      <Image
        source={source}
        style={[{ width: size, height: size }, style]}
        resizeMode="contain"
      />
    );
  }

  // Placeholder: simple rounded mark in brand green so layouts/animations
  // can be built and previewed before the final SVG/PNG logo is supplied.
  return (
    <View
      style={[
        styles.placeholder,
        {
          width: size,
          height: size,
          borderRadius: size * 0.28,
          backgroundColor: variant === 'white' ? Colors.white : Colors.primaryDark,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

import React from 'react';
import { View, StyleSheet, ViewStyle, Platform } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { GlassColors } from '../../constants/glass-colors';

type Props = {
  children: React.ReactNode;
  style?: ViewStyle | ViewStyle[];
  /** Blur strength — matches the backdrop-filter blur px in the mockups roughly. */
  intensity?: number;
  /** 'light' fill (default cards/rows) vs 'strong' (headers/tab bar) vs 'dark' (premium card). */
  tint?: 'light' | 'strong' | 'dark';
  borderRadius?: number;
  /**
   * Optional gradient fill instead of a flat translucent color — used
   * by hero/streak/premium cards, which combine backdrop-filter blur
   * WITH a tinted gradient in the source mockups.
   */
  gradientColors?: readonly [string, string, ...string[]];
};

/**
 * Real frosted-glass surface: expo-blur's BlurView + a translucent fill
 * + hairline border + soft shadow, matching the mockups' --glass-fill /
 * --glass-border / --shadow-glass tokens.
 *
 * NOTE (confirmed): BlurView renders correctly on iOS/Android but does
 * NOT blur on Expo Web — on `npx expo start` -> `w` it'll show as a
 * flat translucent panel with no blur. That's an Expo Web limitation,
 * not a bug here; verify the blur itself on a device/simulator.
 */
export function GlassSurface({
  children,
  style,
  intensity = 40,
  tint = 'light',
  borderRadius = 20,
  gradientColors,
}: Props) {
  const fillColor =
    tint === 'dark' ? GlassColors.glassDarkFill : tint === 'strong' ? GlassColors.glassFillStrong : GlassColors.glassFill;
  const borderColor = tint === 'dark' ? GlassColors.glassDarkBorder : GlassColors.glassBorder;

  return (
    <View style={[{ borderRadius, overflow: 'hidden' }, styles.shadow, style]}>
      <BlurView
        intensity={Platform.OS === 'web' ? 0 : intensity}
        tint={tint === 'dark' ? 'dark' : 'light'}
        style={[StyleSheet.absoluteFill]}
      />
      {gradientColors ? (
        <LinearGradient
          colors={gradientColors}
          style={[StyleSheet.absoluteFill, { borderRadius, borderWidth: 1, borderColor }]}
        />
      ) : (
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: fillColor, borderRadius, borderWidth: 1, borderColor },
          ]}
        />
      )}
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: {
    shadowColor: '#12140F',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 20,
    elevation: 6,
  },
  content: {
    // content sits above the blur/fill layers
  },
});

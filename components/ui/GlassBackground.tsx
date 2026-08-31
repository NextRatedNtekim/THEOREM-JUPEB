import React from 'react';
import { View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { GlassBlobs, GlassColors } from '../../constants/glass-colors';
import { Colors } from '../../constants/colors';

/** Same blob layout, recolored with the brand green palette — used on
 * Splash / Onboarding / Auth so those screens get the Liquid Glass
 * treatment while keeping their own established colors (confirmed).
 */
const BrandBlobs = GlassBlobs.map((blob) => ({
  ...blob,
  colors: (blob.key === 'blob-3'
    ? [Colors.primaryLight, 'transparent']
    : [Colors.primaryLight, Colors.primaryDark]) as readonly [string, string],
}));

type Props = { variant?: 'lime' | 'brand' | 'dark' };

const DarkBlobs = GlassBlobs.map((blob) => ({
  ...blob,
  colors: (blob.key === 'blob-3'
    ? [GlassColors.forest2, 'transparent']
    : [GlassColors.forest2, GlassColors.forest1]) as readonly [string, string],
  opacity: blob.opacity * 0.6,
}));

/**
 * The three soft color blobs sitting behind the glass content in every
 * "Liquid Glass" mockup — gives BlurView something with color/contrast
 * to actually blur, and matches the .blob-1/2/3 rules exactly.
 */
export function GlassBackground({ variant = 'lime' }: Props) {
  const blobs = variant === 'brand' ? BrandBlobs : variant === 'dark' ? DarkBlobs : GlassBlobs;
  const bgColors =
    variant === 'brand'
      ? ([Colors.background, '#F1F5E9', '#EAF0DC'] as const)
      : variant === 'dark'
      ? (['#12140F', '#0B0D08', '#000000'] as const)
      : ([GlassColors.screenBgTop, GlassColors.screenBgMid, GlassColors.screenBgBottom] as const);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient colors={bgColors} style={StyleSheet.absoluteFill} />
      {blobs.map((blob) => (
        <LinearGradient
          key={blob.key}
          colors={[...blob.colors]}
          style={[
            styles.blob,
            {
              width: blob.size,
              height: blob.size,
              borderRadius: blob.size / 2,
              opacity: blob.opacity,
              top: blob.top,
              bottom: (blob as any).bottom,
              left: (blob as any).left,
              right: (blob as any).right,
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  blob: { position: 'absolute' },
});

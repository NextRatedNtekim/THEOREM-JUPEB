import React from 'react';
import { View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { GlassBlobs, GlassColors } from '../../constants/glass-colors';
import { Colors } from '../../constants/colors';
import { useTheme } from '../../store/ThemeContext';

const BrandBlobs = GlassBlobs.map((blob) => ({
  ...blob,
  colors: (blob.key === 'blob-3' ? [Colors.primaryLight, 'transparent'] : [Colors.primaryLight, Colors.primaryDark]) as readonly [string, string],
}));

const DarkBlobs = GlassBlobs.map((blob) => ({
  ...blob,
  colors: (blob.key === 'blob-3' ? [GlassColors.forest2, 'transparent'] : [GlassColors.forest2, GlassColors.forest1]) as readonly [string, string],
  opacity: blob.opacity * 0.6,
}));

// Same lime/forest blobs as light mode, dimmed slightly to sit correctly
// against a dark screen background — colors themselves are unchanged
// per the dark mockups (only ink/background/glass tokens invert).
const LimeBlobsForDarkScheme = GlassBlobs.map((blob) => ({ ...blob, opacity: blob.opacity * 0.75 }));

type Props = { variant?: 'lime' | 'brand' | 'dark' };

export function GlassBackground({ variant = 'lime' }: Props) {
  const { scheme } = useTheme();
  const isDarkScheme = variant === 'lime' && scheme === 'dark';

  const blobs = variant === 'brand' ? BrandBlobs : variant === 'dark' ? DarkBlobs : isDarkScheme ? LimeBlobsForDarkScheme : GlassBlobs;
  const bgColors =
    variant === 'brand'
      ? ([Colors.background, '#F1F5E9', '#EAF0DC'] as const)
      : variant === 'dark'
      ? (['#12140F', '#0B0D08', '#000000'] as const)
      : isDarkScheme
      ? (['#1B1F14', '#12140F', '#171A11'] as const)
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

const styles = StyleSheet.create({ blob: { position: 'absolute' } });

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { GlassBlobs, GlassColors, GlassColorsDark } from '../../constants/glass-colors';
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

// Dark mode: the bright lime circles of light mode sat behind text and made
// it unreadable (muted text over them was 2.3:1). In dark they become deep,
// low-key olive shapes — same layout and brand hue, but quiet enough that
// light text keeps full contrast on top of them.
const DARK_BLOB_STYLE: Record<string, { colors: readonly [string, string]; opacity: number }> = {
  'blob-1': { colors: ['#7A9A33', '#33441A'], opacity: 0.5 },
  'blob-2': { colors: ['#4C6A22', '#2A3A15'], opacity: 0.2 },
  'blob-3': { colors: ['#6B8C2A', 'transparent'], opacity: 0.2 },
};
const LimeBlobsForDarkScheme = GlassBlobs.map((blob) => ({ ...blob, ...DARK_BLOB_STYLE[blob.key] }));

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
      ? ([GlassColorsDark.screenBgTop, GlassColorsDark.screenBgMid, GlassColorsDark.screenBgBottom] as const)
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

import React from 'react';
import { View, StyleSheet, ViewStyle, Platform } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { GlassColors } from '../../constants/glass-colors';
import { useTheme } from '../../store/ThemeContext';

type Props = {
  children: React.ReactNode;
  style?: ViewStyle | ViewStyle[];
  intensity?: number;
  tint?: 'light' | 'strong' | 'dark';
  borderRadius?: number;
  gradientColors?: readonly [string, string, ...string[]];
};

export function GlassSurface({ children, style, intensity = 40, tint = 'light', borderRadius = 20, gradientColors }: Props) {
  const { colors, scheme } = useTheme();
  const fillColor = tint === 'dark' ? colors.glassDarkFill : tint === 'strong' ? colors.glassFillStrong : colors.glassFill;
  const borderColor = tint === 'dark' ? colors.glassDarkBorder : colors.glassBorder;
  // Dark-tint surfaces (premium banners etc.) are deliberately dark
  // cards regardless of app theme, so they always blur dark. Light/
  // strong surfaces should sample correctly against whichever
  // background the app scheme actually renders.
  const blurTint = tint === 'dark' ? 'dark' : scheme === 'dark' ? 'dark' : 'light';

  return (
    <View style={[{ borderRadius, overflow: 'hidden' }, styles.shadow, style]}>
      <BlurView intensity={Platform.OS === 'web' ? 0 : intensity} tint={blurTint} style={[StyleSheet.absoluteFill]} />
      {gradientColors ? (
        <LinearGradient colors={gradientColors} style={[StyleSheet.absoluteFill, { borderRadius, borderWidth: 1, borderColor }]} />
      ) : (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: fillColor, borderRadius, borderWidth: 1, borderColor }]} />
      )}
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: { shadowColor: '#12140F', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.14, shadowRadius: 20, elevation: 6 },
  // flex: 1 is the fix — without it, a child relying on flex:1 to
  // center itself (e.g. an icon button) has no sized box to fill and
  // collapses to its intrinsic size in the top-left corner instead.
  content: { flex: 1 },
});

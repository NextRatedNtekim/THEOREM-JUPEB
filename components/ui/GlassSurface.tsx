import React from 'react';
import { View, StyleSheet, ViewStyle, Platform } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { GlassColors } from '../../constants/glass-colors';

type Props = {
  children: React.ReactNode;
  style?: ViewStyle | ViewStyle[];
  intensity?: number;
  tint?: 'light' | 'strong' | 'dark';
  borderRadius?: number;
  gradientColors?: readonly [string, string, ...string[]];
};

export function GlassSurface({ children, style, intensity = 40, tint = 'light', borderRadius = 20, gradientColors }: Props) {
  const fillColor =
    tint === 'dark' ? GlassColors.glassDarkFill : tint === 'strong' ? GlassColors.glassFillStrong : GlassColors.glassFill;
  const borderColor = tint === 'dark' ? GlassColors.glassDarkBorder : GlassColors.glassBorder;

  return (
    <View style={[{ borderRadius, overflow: 'hidden' }, styles.shadow, style]}>
      <BlurView intensity={Platform.OS === 'web' ? 0 : intensity} tint={tint === 'dark' ? 'dark' : 'light'} style={[StyleSheet.absoluteFill]} />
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
  content: {},
});

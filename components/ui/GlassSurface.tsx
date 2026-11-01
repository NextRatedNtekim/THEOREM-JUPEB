import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../store/ThemeContext';

type Props = {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** 'light' = standard card, 'strong' = more opaque (raised), 'dark' = deliberately dark banner. */
  tint?: 'light' | 'strong' | 'dark';
  borderRadius?: number;
  /** Optional brand gradient laid over the fill (hero cards). */
  gradientColors?: readonly [string, string, ...string[]];
  /** Accepted for backwards compatibility; the surface no longer blurs. */
  intensity?: number;
};

/**
 * THEOREM card surface — "frosted solid".
 *
 * It used to stack a BlurView, a translucent fill and an `elevation` shadow.
 * On Android that produced the grey trails/rectangles behind text: expo-blur
 * does not blur there (it falls back to a plain translucent layer), and an
 * elevation shadow shows THROUGH a translucent fill. Now:
 *   - a near-opaque fill (see GlassColors.glassFill) so nothing shows through,
 *   - a hairline border,
 *   - a soft shadow drawn with `boxShadow`, which is rendered only OUTSIDE the
 *     card's edge, so it can never bleed into the translucent area,
 *   - the same look on every device, and no per-card blur cost.
 * The props are unchanged, so every existing screen picks this up as-is.
 */
export function GlassSurface({ children, style, tint = 'light', borderRadius = 20, gradientColors }: Props) {
  const { colors, scheme } = useTheme();

  const fill = tint === 'dark' ? colors.glassDarkFill : tint === 'strong' ? colors.glassFillStrong : colors.glassFill;
  const border = tint === 'dark' ? colors.glassDarkBorder : colors.glassBorder;
  const depth = tint === 'strong' ? 1.25 : 1;
  const boxShadow = `0 0 0 1px ${colors.edge}, 0 ${Math.round(8 * depth)}px ${Math.round(24 * depth)}px ${colors.shadow}`;

  return (
    <View style={[{ borderRadius, boxShadow } as ViewStyle, style]}>
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { borderRadius, overflow: 'hidden', backgroundColor: fill, borderWidth: 1, borderColor: border }]}
      >
        {gradientColors && (
          <LinearGradient colors={gradientColors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        )}
        {/* A faint top highlight gives the "glass" feel without any transparency tricks. */}
        <LinearGradient
          colors={scheme === 'dark' ? ['rgba(255,255,255,0.05)', 'rgba(255,255,255,0)'] : ['rgba(255,255,255,0.55)', 'rgba(255,255,255,0)']}
          style={styles.highlight}
        />
      </View>
      <View style={{ flex: 1, borderRadius, overflow: 'hidden' }}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  highlight: { position: 'absolute', top: 0, left: 0, right: 0, height: '45%' },
});

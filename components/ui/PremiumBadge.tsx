import { LinearGradient } from 'expo-linear-gradient';
import { Crown } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { GlassColors } from '../../constants/glass-colors';

type Props = {
  /** Only render (and animate in) once this is true. */
  visible: boolean;
};

/**
 * Status-only premium indicator for the Home header.
 *
 * Deliberately NOT an avatar-corner badge: the Avatar component already
 * uses its bottom-right corner for the camera/edit-photo affordance, so
 * a second badge docked there would collide with it. This instead
 * elevates the existing inline chip next to the username — a gradient
 * fill + real shadow to lift it off the page (the old flat
 * `colors.lime` background blended into every other lime element on
 * the screen), plus a one-time "pop + shimmer" entrance the moment
 * `visible` flips true. It never re-animates after that, and it is not
 * pressable — it's a pure status indicator, not a button (per product
 * decision: tapping does nothing).
 */
export function PremiumBadge({ visible }: Props) {
  const scale = useRef(new Animated.Value(0.4)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const shimmerX = useRef(new Animated.Value(-1)).current;
  const [hasAnimated, setHasAnimated] = useState(false);
  const [mounted, setMounted] = useState(visible);

  useEffect(() => {
    if (!visible || hasAnimated) return;
    setMounted(true);
    setHasAnimated(true);

    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 220,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        friction: 5,
        tension: 140,
        useNativeDriver: true,
      }),
      Animated.timing(shimmerX, {
        toValue: 1,
        duration: 700,
        delay: 120,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [visible, hasAnimated, opacity, scale, shimmerX]);

  // If premium is already active on first render (returning user),
  // skip the entrance animation entirely rather than replaying a
  // "just activated" moment that didn't actually just happen.
  useEffect(() => {
    if (visible && !hasAnimated) {
      opacity.setValue(1);
      scale.setValue(1);
      setMounted(true);
      setHasAnimated(true);
    }
    // Only ever runs on mount — see dependency array.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!mounted) return null;

  const shimmerTranslate = shimmerX.interpolate({
    inputRange: [-1, 1],
    outputRange: [-60, 90],
  });

  return (
    <Animated.View style={{ opacity, transform: [{ scale }] }}>
      <View style={styles.clip}>
        <LinearGradient
          colors={[GlassColors.lime, GlassColors.limeDeep]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.pill}
        >
          <Crown size={18} color="#173404" strokeWidth={2.5} fill="#173404" />
          {/* <Text style={styles.label}>Premium</Text> */}
        </LinearGradient>

        {/* One-time diagonal light sweep across the pill, on activation. */}
        <Animated.View
          pointerEvents="none"
          style={[styles.shimmer, { transform: [{ translateX: shimmerTranslate }, { rotate: '20deg' }] }]}
        />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  clip: { borderRadius: 11, overflow: 'hidden' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 11,
    // Real lift instead of sitting flush with the page — the badge
    // needs to read as a distinct, elevated element, not another flat
    // lime shape among the rest of the screen.
    shadowColor: '#3E5A17',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.28,
    shadowRadius: 5,
    elevation: 4,
  },
  label: { fontSize: 10.5, fontFamily: 'Manrope_800ExtraBold', color: '#173404', letterSpacing: 0.2 },
  shimmer: {
    position: 'absolute',
    top: -10,
    bottom: -10,
    width: 18,
    backgroundColor: 'rgba(255,255,255,0.55)',
  },
});

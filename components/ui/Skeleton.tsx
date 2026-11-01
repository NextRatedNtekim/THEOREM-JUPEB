import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleProp, StyleSheet, View, ViewStyle, DimensionValue } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../store/ThemeContext';

/**
 * Skeleton placeholders — the app's loading state.
 *
 * Instead of a spinner on an empty screen, content areas show grey blocks in
 * the shape of what is about to appear, with a soft shimmer sweeping across.
 * The layout doesn't jump when the data arrives, and the screen reads as
 * "loading" rather than "empty". Spinners are kept only inside buttons.
 */
export function Skeleton({
  width = '100%',
  height = 14,
  radius = 8,
  style,
}: {
  width?: DimensionValue;
  height?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(progress, { toValue: 1, duration: 1300, easing: Easing.inOut(Easing.ease), useNativeDriver: true })
    );
    loop.start();
    return () => loop.stop();
  }, [progress]);

  const translateX = progress.interpolate({ inputRange: [0, 1], outputRange: [-240, 240] });

  return (
    <View style={[{ width, height, borderRadius: radius, backgroundColor: colors.skeleton, overflow: 'hidden' }, style]}>
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateX }] }]}>
        <LinearGradient
          colors={['transparent', colors.skeletonShine, 'transparent']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={{ width: 160, height: '100%' }}
        />
      </Animated.View>
    </View>
  );
}

/** A card-shaped skeleton: icon tile + two lines (the common list row). */
export function SkeletonRow() {
  const { colors } = useTheme();
  return (
    <View style={[styles.row, { backgroundColor: colors.glassFill, borderColor: colors.glassBorder }]}>
      <Skeleton width={44} height={44} radius={14} />
      <View style={{ flex: 1, gap: 8 }}>
        <Skeleton width="62%" height={14} />
        <Skeleton width="38%" height={11} />
      </View>
    </View>
  );
}

export function SkeletonList({ count = 5 }: { count?: number }) {
  return (
    <View style={styles.list} accessibilityLabel="Loading">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonRow key={i} />
      ))}
    </View>
  );
}

/** A big hero-card skeleton (streak / continue-learning cards). */
export function SkeletonCard({ height = 120 }: { height?: number }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.card, { height, backgroundColor: colors.glassFill, borderColor: colors.glassBorder }]}>
      <Skeleton width="35%" height={12} />
      <Skeleton width="55%" height={22} radius={10} />
      <Skeleton width="80%" height={10} />
    </View>
  );
}

/** Home screen skeleton: header, streak card, continue card, two tiles. */
export function HomeSkeleton() {
  return (
    <View style={{ gap: 16 }} accessibilityLabel="Loading">
      <View style={{ gap: 8 }}>
        <Skeleton width={110} height={12} />
        <Skeleton width={170} height={24} radius={10} />
      </View>
      <SkeletonCard height={112} />
      <SkeletonCard height={168} />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Skeleton width="48%" height={96} radius={20} />
        <Skeleton width="48%" height={96} radius={20} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 10, paddingHorizontal: 20, paddingTop: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 15, borderRadius: 18, borderWidth: 1 },
  card: { borderRadius: 22, borderWidth: 1, padding: 18, gap: 12, justifyContent: 'center' },
});

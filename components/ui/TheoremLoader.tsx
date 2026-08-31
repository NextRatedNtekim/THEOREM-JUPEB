import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { TheoremMark } from './TheoremMark';

type Props = {
  size?: number;
  variant?: 'green' | 'white';
};

/**
 * THEOREM's branded loading state — a gently pulsing tree mark instead
 * of a generic ActivityIndicator. Use this anywhere the app needs a
 * loading state (screen transitions, data fetches, download progress)
 * so the brand shows up consistently instead of a platform spinner.
 *
 * Usage: <TheoremLoader /> or <TheoremLoader size={40} variant="white" />
 */
export function TheoremLoader({ size = 48, variant = 'green' }: Props) {
  const pulse = useRef(new Animated.Value(0.6)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 650,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.6,
          duration: 650,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <View style={styles.container}>
      <Animated.View style={{ opacity: pulse, transform: [{ scale: pulse }] }}>
        <TheoremMark size={size} variant={variant} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'center' },
});

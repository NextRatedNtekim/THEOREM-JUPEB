import React, { useEffect } from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import MaskedView from '@react-native-masked-view/masked-view';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Logo } from '../../constants/assets';
import { Colors } from '../../constants/colors';

const { width } = Dimensions.get('window');
const MARK_SIZE = 140;

type Props = {
  /** Called once the entrance animation has finished, so you can trigger navigation */
  onReady?: () => void;
  variant?: 'green' | 'white';
};

export function TheoremSplashScreen({ onReady, variant = 'green' }: Props) {
  // Entrance
  const scale = useSharedValue(0.6);
  const opacity = useSharedValue(0);
  const rotate = useSharedValue(-8);

  // Idle / ambient loops
  const glow = useSharedValue(0.4);
  const breathe = useSharedValue(0);
  const shimmerX = useSharedValue(-MARK_SIZE);
  const orbit = useSharedValue(0);

  useEffect(() => {
    // 1. Entrance: settle in with a slight overshoot rotation, then fade+scale up
    opacity.value = withTiming(1, { duration: 500, easing: Easing.out(Easing.cubic) });
    scale.value = withSequence(
      withTiming(1.08, { duration: 550, easing: Easing.out(Easing.back(1.6)) }),
      withTiming(1, { duration: 220, easing: Easing.inOut(Easing.ease) })
    );
    rotate.value = withTiming(0, { duration: 650, easing: Easing.out(Easing.cubic) });

    // 2. Ambient glow pulse behind the mark, starts once entrance settles
    glow.value = withDelay(
      500,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
          withTiming(0.4, { duration: 1400, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        false
      )
    );

    // 3. Gentle breathing float (translateY)
    breathe.value = withDelay(
      600,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 1800, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        false
      )
    );

    // 4. Diagonal shimmer sweep across the mark, looping
    shimmerX.value = withDelay(
      700,
      withRepeat(
        withSequence(
          withTiming(MARK_SIZE, { duration: 1200, easing: Easing.inOut(Easing.ease) }),
          withTiming(MARK_SIZE, { duration: 900 }), // pause between sweeps
          withTiming(-MARK_SIZE, { duration: 0 }) // reset instantly
        ),
        -1,
        false
      )
    );

    // 5. Orbiting accent dot
    orbit.value = withRepeat(withTiming(1, { duration: 3200, easing: Easing.linear }), -1, false);

    const readyTimeout = setTimeout(() => onReady?.(), 1400);

    return () => {
      clearTimeout(readyTimeout);
      [scale, opacity, rotate, glow, breathe, shimmerX, orbit].forEach(cancelAnimation);
    };
  }, []);

  const markStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { scale: scale.value },
      { rotate: `${rotate.value}deg` },
      { translateY: breathe.value * -6 },
    ],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glow.value * 0.55,
    transform: [{ scale: 0.9 + glow.value * 0.35 }],
  }));

  const shimmerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shimmerX.value }, { rotate: '20deg' }],
  }));

  const orbitStyle = useAnimatedStyle(() => {
    const angle = orbit.value * Math.PI * 2;
    const radius = MARK_SIZE * 0.62;
    return {
      opacity: opacity.value,
      transform: [
        { translateX: Math.cos(angle) * radius },
        { translateY: Math.sin(angle) * radius },
        { scale: 0.6 + 0.4 * Math.sin(angle * 2 + 1) },
      ],
    };
  });

  const markSource = variant === 'white' ? (Logo as any).markWhite : (Logo as any).mark;

  return (
    <View style={styles.container}>
      {/* Ambient glow behind the logo */}
      <Animated.View style={[styles.glow, glowStyle]} />

      {/* Orbiting accent dot */}
      <Animated.View style={[styles.orbitDot, orbitStyle]} />

      {/* Logo with shimmer sweep masked to its own alpha shape */}
      <Animated.View style={markStyle}>
        <MaskedView
          style={{ width: MARK_SIZE, height: MARK_SIZE }}
          maskElement={
            <Animated.Image
              source={markSource}
              style={{ width: MARK_SIZE, height: MARK_SIZE }}
              resizeMode="contain"
            />
          }
        >
          {/* Base fill = brand color */}
          <View
            style={{
              width: MARK_SIZE,
              height: MARK_SIZE,
              backgroundColor: variant === 'white' ? Colors.white : Colors.primaryDark,
            }}
          />
          {/* Shimmer band sweeping across, clipped to the mask */}
          <Animated.View style={[StyleSheet.absoluteFill, shimmerStyle]}>
            <LinearGradient
              colors={['transparent', 'rgba(255,255,255,0.85)', 'transparent']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ width: MARK_SIZE * 0.5, height: MARK_SIZE * 2.4 }}
            />
          </Animated.View>
        </MaskedView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
  },
  glow: {
    position: 'absolute',
    width: MARK_SIZE * 1.8,
    height: MARK_SIZE * 1.8,
    borderRadius: (MARK_SIZE * 1.8) / 2,
    backgroundColor: Colors.primaryDark,
    // soft glow via shadow (works well on iOS; on Android pair with elevation or a blurred PNG)
    shadowColor: Colors.primaryDark,
    shadowOpacity: 0.9,
    shadowRadius: 60,
    shadowOffset: { width: 0, height: 0 },
  },
  orbitDot: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.primaryDark,
  },
});

import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { GlassBackground } from '../components/ui/GlassBackground';
import { TheoremMark } from '../components/ui/TheoremMark';
import { Colors, Gradients } from '../constants/colors';
import { Typography } from '../constants/typography';

/**
 * Splash screen.
 *
 * The UI kit contains two splash variants:
 *   01_Splash Screen  -> plain light background, green mark only
 *   02_Splash Screen  -> full brand gradient, white mark + "THEOREM"
 *                        wordmark + tagline
 *
 * Flagged in chat as a PRD/UI question (are these two sequential phases
 * of one animation, or alternates?). Until that's answered, this screen
 * implements the most natural reading: phase 1 (mark fades/scales in on
 * light bg) -> phase 2 (cross-fades into the full gradient brand screen)
 * -> navigates to onboarding. Easy to collapse to a single phase once
 * confirmed.
 */

/**
 * DEV-ONLY SHORTCUT.
 * Set this to true to skip Splash -> Onboarding -> Auth entirely and
 * land straight on the main tabs, so you can work on Home/Library/CBT/
 * etc. without clicking through the auth flow every reload.
 *
 * Set it back to false (or delete this block) when you're ready to
 * build/test the auth screens again — nothing else changes; this is
 * the only line that needs to move.
 */
const DEV_SKIP_TO_TABS = false;

export default function SplashScreen() {
  const router = useRouter();
  const markScale = useRef(new Animated.Value(0.8)).current;
  const markOpacity = useRef(new Animated.Value(0)).current;
  const brandOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (DEV_SKIP_TO_TABS) {
      router.replace('/(tabs)');
      return;
    }

    Animated.sequence([
      // Phase 1: logo fades + scales in on light background
      Animated.parallel([
        Animated.timing(markOpacity, {
          toValue: 1,
          duration: 800,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(markScale, {
          toValue: 1,
          duration: 800,
          easing: Easing.out(Easing.back(1.2)),
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(400),
      // Phase 2: cross-fade into full brand gradient + wordmark
      Animated.timing(brandOpacity, {
        toValue: 1,
        duration: 450,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.delay(800),
    ]).start(() => {
      router.replace('/onboarding');
    });
  }, []);

  return (
    <View style={styles.root}>
      {/* Ambient glass blobs (brand green palette) sit behind phase 1 */}
      <GlassBackground variant="brand" />

      {/* Phase 1 layer: light background + mark */}
      <View style={styles.lightLayer}>
        <Animated.View style={{ opacity: markOpacity, transform: [{ scale: markScale }] }}>
          <TheoremMark size={100} variant="green" />
        </Animated.View>
      </View>

      {/* Phase 2 layer: full gradient brand lockup, fades over phase 1 */}
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: brandOpacity }]}>
        <LinearGradient colors={[...Gradients.splash]} style={styles.gradientLayer}>
          <View style={styles.lockup}>
            <TheoremMark size={65} variant="white" />
            <View>
              <Text style={styles.wordmark}>THEOREM</Text>
              <Text style={styles.tagline}>...turning aspirations into reality</Text>
            </View>
          </View>
        </LinearGradient>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  lightLayer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gradientLayer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  wordmark: {
    ...Typography.h2,
    color: Colors.white,
    letterSpacing: 1,
  },
  tagline: {
    ...Typography.caption,
    color: Colors.white,
    opacity: 0.9,
  },
});

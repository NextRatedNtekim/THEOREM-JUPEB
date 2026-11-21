import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import Svg, { Circle } from 'react-native-svg';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { TheoremMark } from '../components/ui/TheoremMark';
import { Typography } from '../constants/typography';
import { checkProfileCompletion, hasSeenOnboarding, type ProfileCompletionResult } from '../lib/session';
import { useAuth } from '../store/AuthContext';
import { DEV_SKIP_TO_TABS } from '../constants/devConfig';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const LOGO_SIZE = 104;
const IRIS_MAX = LOGO_SIZE * 1.6;

/**
 * Cinematic reveal, deep-gradient direction (confirmed) — dark
 * background, bold iris/wipe logo reveal, real checkpoint-driven
 * progress, cross-fade hand-off into the next screen via the 'fade'
 * animation set on the target screens in app/_layout.tsx.
 */
const BG_GRADIENT = ['#050703', '#0F1A08', '#1B2E0A'] as const;

/**
 * Ceiling on how long the splash is allowed to hold the app before it
 * is forced to navigate. A safety net, not the normal path: a returning
 * student is resolved from local storage almost instantly (session in
 * AsyncStorage, setup-complete marker in lib/session.ts).
 *
 * It used to be 2.5s, and the fallback destination when it fired was
 * wrong for signed-in students (combination setup, or onboarding if the
 * session hadn't finished restoring) — which is why logged-in users kept
 * being asked for their combination / sent to sign in again on slow
 * networks. See goTo() for the corrected fallbacks.
 */
const MAX_SPLASH_MS = 8000;

/**
 * Floor so the brand moment isn't flashed and gone if every real step
 * resolves near-instantly. This is a deliberate exception to "never
 * hold a splash open artificially" — an elaborate reveal needs a
 * minimum window to actually play, and this is it. It never delays
 * navigation once MAX_SPLASH_MS is hit.
 */
const MIN_SPLASH_MS = 1100;

/** Brief self-fade before handing off, so the cross-fade has something
 * fading FROM — the actual reveal of the destination screen comes from
 * the 'fade' animation on the target Stack.Screen, not from this alone. */
const HANDOFF_FADE_MS = 220;

type Step = { target: number; label: string };

const STEPS: Record<string, Step> = {
  mounted: { target: 0.18, label: 'Starting up' },
  sessionKnown: { target: 0.6, label: 'Checking your session' },
  profileKnown: { target: 0.92, label: 'Loading your profile' },
  ready: { target: 1, label: 'Ready' },
};

type ProfileState = ProfileCompletionResult['status'] | null;

export default function SplashScreen() {
  const router = useRouter();
  const { status, user } = useAuth();

  // Iris/wipe reveal: a circular window (overflow: hidden) grows from
  // 0 to IRIS_MAX, clipping the logo underneath — the classic "iris"
  // transition. A traveling glow ring (SVG) rides the edge of the
  // window as it expands, fading out once the reveal completes.
  const iris = useRef(new Animated.Value(0)).current;
  const logoLift = useRef(new Animated.Value(14)).current;

  // One-time diagonal shine across the mark, right after the iris
  // finishes opening.
  const shineX = useRef(new Animated.Value(-1)).current;

  const textOpacity = useRef(new Animated.Value(0)).current;
  const textY = useRef(new Animated.Value(10)).current;

  const progress = useRef(new Animated.Value(0)).current;
  const [stepLabel, setStepLabel] = useState(STEPS.mounted.label);

  const rootOpacity = useRef(new Animated.Value(1)).current;

  const mountedAt = useRef(Date.now()).current;
  const navigated = useRef(false);

  const statusRef = useRef(status);
  const userRef = useRef(user);
  useEffect(() => {
    statusRef.current = status;
    userRef.current = user;
  }, [status, user]);

  const goTo = async (profileState: ProfileState) => {
    if (navigated.current) return;
    // FIX (stay signed in): if the saved login is still being restored (status
    // 'loading') we do NOT know the student is signed out. The safety ceiling
    // used to fire here and treat "still loading" as "signed out", sending
    // returning students to the intro screens on slow networks. Wait instead;
    // the status effect below calls goTo as soon as the answer is known (the
    // restore is time-boxed in AuthContext, so this cannot hang).
    if (statusRef.current === 'loading') return;
    navigated.current = true;

    // Only a DEFINITE 'incomplete' answer sends a signed-in student to
    // combination setup (that's a brand-new signup who hasn't finished).
    // 'complete', 'error' (lookup failed — dropped connection) and null
    // (answer didn't arrive before the safety ceiling) all land in the
    // app: a returning student must never be pushed back through setup
    // over a slow or failed request.
    const signedIn = statusRef.current === 'authenticated' && !!userRef.current;
    // A signed-out student who has already seen the intro slides goes straight
    // to the sign-in options instead of the intro on every cold start.
    const target = !signedIn
      ? (await hasSeenOnboarding())
        ? '/(auth)/welcome'
        : '/onboarding'
      : profileState === 'incomplete'
      ? '/combination/track'
      : '/(tabs)';

    Animated.timing(rootOpacity, {
      toValue: 0,
      duration: HANDOFF_FADE_MS,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start(() => router.replace(target as any));
  };

  const advanceTo = (step: Step) => {
    setStepLabel(step.label);
    Animated.timing(progress, {
      toValue: step.target,
      duration: 320,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  };

  // Entrance animation — runs once, regardless of auth/network timing.
  useEffect(() => {
    if (DEV_SKIP_TO_TABS) {
      router.replace('/(tabs)');
      return;
    }

    advanceTo(STEPS.mounted);

    Animated.sequence([
      Animated.parallel([
        Animated.timing(iris, {
          toValue: 1,
          duration: 780,
          easing: Easing.out(Easing.back(1.15)),
          useNativeDriver: false, // width/height/SVG radius aren't native-driver eligible
        }),
        Animated.timing(logoLift, {
          toValue: 0,
          duration: 680,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(shineX, {
        toValue: 1,
        duration: 550,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

    Animated.parallel([
      Animated.timing(textOpacity, { toValue: 1, duration: 420, delay: 460, easing: Easing.out(Easing.ease), useNativeDriver: true }),
      Animated.timing(textY, { toValue: 0, duration: 420, delay: 460, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Real checkpoint: session-restore finished.
  useEffect(() => {
    if (DEV_SKIP_TO_TABS || status === 'loading') return;
    advanceTo(STEPS.sessionKnown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  // Real checkpoint: profile-completeness resolved, then hand off.
  useEffect(() => {
    if (DEV_SKIP_TO_TABS || status === 'loading') return;

    let cancelled = false;
    (async () => {
      let profileState: ProfileState = null;
      if (status === 'authenticated' && user) {
        const result = await checkProfileCompletion(user.id);
        if (cancelled) return;
        profileState = result.status;
      }
      advanceTo(STEPS.profileKnown);

      const elapsed = Date.now() - mountedAt;
      const remainingForEntrance = Math.max(0, MIN_SPLASH_MS - elapsed);
      setTimeout(() => {
        if (cancelled) return;
        advanceTo(STEPS.ready);
        goTo(profileState);
      }, remainingForEntrance);
    })();

    return () => {
      cancelled = true;
    };
    // Keyed on the user's id, not the `user` object: Supabase hands back a
    // new object on every token refresh, which used to cancel and restart
    // this check mid-flight and push the hand-off past the ceiling.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, user?.id]);

  // Safety ceiling.
  useEffect(() => {
    if (DEV_SKIP_TO_TABS) return;
    const timer = setTimeout(() => {
      advanceTo(STEPS.ready);
      goTo(null);
    }, MAX_SPLASH_MS);
    return () => clearTimeout(timer);
  }, []);

  const irisSize = iris.interpolate({ inputRange: [0, 1], outputRange: [0, IRIS_MAX], extrapolate: 'clamp' });
  const ringRadius = iris.interpolate({ inputRange: [0, 1], outputRange: [0, IRIS_MAX / 2], extrapolate: 'clamp' });
  const ringOpacity = iris.interpolate({ inputRange: [0, 0.15, 0.75, 1], outputRange: [0, 1, 1, 0] });
  const shineTranslate = shineX.interpolate({ inputRange: [-1, 1], outputRange: [-LOGO_SIZE, LOGO_SIZE * 1.4] });
  const progressWidth = progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  return (
    <Animated.View style={[styles.root, { opacity: rootOpacity }]}>
      <StatusBar style="light" />
      <LinearGradient colors={BG_GRADIENT} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={StyleSheet.absoluteFill} />

      <View style={styles.center}>
        <Animated.View style={{ transform: [{ translateY: logoLift }] }}>
          <View style={styles.logoFrame}>
            {/* Traveling glow ring riding the edge of the iris as it opens. */}
            <Svg width={IRIS_MAX} height={IRIS_MAX} style={styles.ringSvg} pointerEvents="none">
              <AnimatedCircle
                cx={IRIS_MAX / 2}
                cy={IRIS_MAX / 2}
                r={ringRadius}
                fill="none"
                stroke="#C8F24A"
                strokeWidth={2.5}
                opacity={ringOpacity}
              />
            </Svg>

            {/* Iris clip: a growing circular window reveals the logo
                underneath from its center outward. */}
            <Animated.View style={[styles.irisClip, { width: irisSize, height: irisSize, borderRadius: IRIS_MAX }]}>
              <View style={styles.logoCenterer}>
                <TheoremMark size={LOGO_SIZE} variant="white" />
                <Animated.View pointerEvents="none" style={[styles.shine, { transform: [{ translateX: shineTranslate }, { rotate: '18deg' }] }]} />
              </View>
            </Animated.View>
          </View>
        </Animated.View>

        <Animated.View style={{ opacity: textOpacity, transform: [{ translateY: textY }], alignItems: 'center' }}>
          <Text style={styles.wordmark}>THEOREM</Text>
          <Text style={styles.tagline}>...turning aspirations into reality</Text>
        </Animated.View>

        <Animated.View style={{ opacity: textOpacity, width: '100%', alignItems: 'center', marginTop: 28 }}>
          <View style={styles.progressTrack}>
            <Animated.View style={[styles.progressFill, { width: progressWidth }]} />
          </View>
          <Text style={styles.progressLabel}>{stepLabel}…</Text>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#050703' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
  logoFrame: { width: IRIS_MAX, height: IRIS_MAX, alignItems: 'center', justifyContent: 'center', marginBottom: 26 },
  ringSvg: { position: 'absolute' },
  irisClip: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  logoCenterer: { width: LOGO_SIZE, height: LOGO_SIZE, alignItems: 'center', justifyContent: 'center' },
  shine: {
    position: 'absolute',
    top: -10,
    bottom: -10,
    width: 24,
    backgroundColor: 'rgba(255,255,255,0.55)',
  },
  wordmark: { ...Typography.h2, color: '#F1F4EC', letterSpacing: 3 },
  tagline: { ...Typography.caption, color: 'rgba(241,244,236,0.6)', marginTop: 4 },
  progressTrack: {
    width: '70%',
    maxWidth: 220,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.12)',
    overflow: 'hidden',
  },
  progressFill: { height: '100%', borderRadius: 3, backgroundColor: '#C8F24A' },
  progressLabel: { ...Typography.caption, color: 'rgba(241,244,236,0.55)', marginTop: 10, fontSize: 11.5 },
});

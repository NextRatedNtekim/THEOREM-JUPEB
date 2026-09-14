import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { GlassBackground } from '../components/ui/GlassBackground';
import { TheoremMark } from '../components/ui/TheoremMark';
import { Colors } from '../constants/colors';
import { Typography } from '../constants/typography';
import { checkProfileCompletion, type ProfileCompletionResult } from '../lib/session';
import { useAuth } from '../store/AuthContext';

/**
 * DEV-ONLY SHORTCUT. Set to false to restore the real Splash ->
 * Onboarding -> Auth flow.
 */
const DEV_SKIP_TO_TABS = false;

const LOGO_SIZE = 104;

/**
 * Ceiling on how long the splash is allowed to hold the app before it
 * is forced to navigate, even if session-restore or the profile check
 * is unusually slow. This is a safety net, not the normal path — on a
 * healthy connection the real steps below almost always finish well
 * under this and we navigate as soon as they do.
 */
const MAX_SPLASH_MS = 2500;

/**
 * Floor so the brand moment isn't flashed and gone if every real step
 * resolves near-instantly (e.g. a cached, already-unauthenticated
 * cold start). Purely about giving the entrance animation room to
 * finish — it does not delay navigation once MAX_SPLASH_MS is hit.
 */
const MIN_SPLASH_MS = 1100;

type Step = { target: number; label: string };

/**
 * Real, named checkpoints — not a fake timer. The bar only ever moves
 * because one of these genuinely happened:
 *   mounted        -> providers/fonts are up and this screen is live
 *   session known  -> AuthContext finished restoring (or failed to)
 *   profile known  -> the profile-completeness check resolved
 *   ready          -> about to hand off to the router
 */
const STEPS: Record<string, Step> = {
  mounted: { target: 0.18, label: 'Starting up' },
  sessionKnown: { target: 0.6, label: 'Checking your session' },
  profileKnown: { target: 0.92, label: 'Loading your profile' },
  ready: { target: 1, label: 'Ready' },
};

/**
 * CHANGED: previously a plain `boolean | null` (true/false from
 * isProfileComplete(), or null meaning "didn't get to check"). That
 * collapsed "no profile yet" and "the lookup itself failed" into the
 * same `false`, so a returning, fully-onboarded user with a network
 * blip right at cold start got silently routed back into
 * /combination/track as if they were brand new. This now carries the
 * real tri-state result through to goTo() so that case can be told
 * apart from a genuinely incomplete profile.
 */
type ProfileState = ProfileCompletionResult['status'] | null;

export default function SplashScreen() {
  const router = useRouter();
  const { status, user } = useAuth();

  // --- Logo reveal: the mark is cropped by an animated container
  // height (0 -> full), bottom-anchored, so it appears to grow into
  // view from the ground up rather than just fading/popping in. This
  // is a real clip, not a color overlay — it works correctly against
  // the gradient + blob background behind it, unlike a solid "curtain"
  // which would need to match a background that isn't a flat color.
  const revealHeight = useRef(new Animated.Value(0)).current;
  const logoLift = useRef(new Animated.Value(14)).current;

  // A single soft diagonal light sweep across the mark right after
  // the reveal finishes — a one-time flourish, not a loop.
  const shineX = useRef(new Animated.Value(-1)).current;

  // Wordmark + tagline, staggered in just after the curtain lifts.
  const textOpacity = useRef(new Animated.Value(0)).current;
  const textY = useRef(new Animated.Value(10)).current;

  // Progress bar fill, driven only by the real checkpoints above.
  const progress = useRef(new Animated.Value(0)).current;
  const [stepLabel, setStepLabel] = useState(STEPS.mounted.label);

  const mountedAt = useRef(Date.now()).current;
  const navigated = useRef(false);

  // The safety-ceiling timeout (below) is set up once on mount, so its
  // callback would otherwise close over the `status`/`user` values
  // from that very first render. These refs are kept in sync every
  // render so that callback — if it ever actually fires — routes
  // using current auth state, not stale mount-time state.
  const statusRef = useRef(status);
  const userRef = useRef(user);
  useEffect(() => {
    statusRef.current = status;
    userRef.current = user;
  }, [status, user]);

  const goTo = (profileState: ProfileState) => {
    if (navigated.current) return;
    navigated.current = true;
    if (statusRef.current === 'unauthenticated' || !userRef.current) {
      router.replace('/onboarding');
      return;
    }
    if (profileState === 'complete') {
      router.replace('/(tabs)');
    } else if (profileState === 'error') {
      // Signed in, but the profile lookup itself failed (dropped
      // connection right after restoring the session, etc). Land in
      // the app rather than force a real, fully-onboarded user back
      // through combination setup — see chat note on this call.
      router.replace('/(tabs)');
    } else {
      // 'incomplete', or null (safety-ceiling fired before the check
      // resolved at all) — unchanged from the original behavior.
      router.replace('/combination/track');
    }
  };

  const advanceTo = (step: Step) => {
    setStepLabel(step.label);
    Animated.timing(progress, {
      toValue: step.target,
      duration: 320,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false, // width/percentage isn't native-driver eligible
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
        Animated.timing(revealHeight, {
          toValue: LOGO_SIZE,
          duration: 680,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: false, // height isn't native-driver eligible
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
      Animated.timing(textOpacity, {
        toValue: 1,
        duration: 420,
        delay: 420,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(textY, {
        toValue: 0,
        duration: 420,
        delay: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Real checkpoint: session-restore finished (AuthContext resolved
  // out of its 'loading' state).
  useEffect(() => {
    if (DEV_SKIP_TO_TABS || status === 'loading') return;
    advanceTo(STEPS.sessionKnown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  // Real checkpoint: profile-completeness resolved (only meaningful
  // once we know there's a user to check), then hand off to the
  // router. Also the only place navigation actually happens on the
  // normal (non-timeout) path.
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, user]);

  // Safety ceiling: never let a slow/hung network call hold the
  // splash past MAX_SPLASH_MS. Falls back to the same routing rule
  // the normal path would have used, just without waiting on the
  // profile check.
  useEffect(() => {
    if (DEV_SKIP_TO_TABS) return;
    const timer = setTimeout(() => {
      advanceTo(STEPS.ready);
      goTo(null);
    }, MAX_SPLASH_MS);
    return () => clearTimeout(timer);
  }, []);

  const shineTranslate = shineX.interpolate({ inputRange: [-1, 1], outputRange: [-LOGO_SIZE, LOGO_SIZE * 1.4] });
  const progressWidth = progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  return (
    <View style={styles.root}>
      <GlassBackground variant="brand" />

      <View style={styles.center}>
        <Animated.View style={{ transform: [{ translateY: logoLift }] }}>
          <View style={styles.logoFrame}>
            {/* Cropping container: height grows 0 -> LOGO_SIZE,
                bottom-anchored, so the mark reveals from the ground
                up as it grows. */}
            <Animated.View style={[styles.revealClip, { height: revealHeight }]}>
              <TheoremMark size={LOGO_SIZE} variant="green" />
            </Animated.View>

            {/* One-time diagonal shine, plays once the reveal finishes. */}
            <Animated.View
              pointerEvents="none"
              style={[styles.shine, { transform: [{ translateX: shineTranslate }, { rotate: '18deg' }] }]}
            />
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
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
  logoFrame: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    justifyContent: 'flex-end',
    marginBottom: 22,
  },
  revealClip: {
    width: LOGO_SIZE,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  shine: {
    position: 'absolute',
    top: -6,
    bottom: -6,
    width: 26,
    backgroundColor: 'rgba(255,255,255,0.5)',
  },
  wordmark: { ...Typography.h2, color: Colors.primaryDark, letterSpacing: 2 },
  tagline: { ...Typography.caption, color: Colors.textSecondary, marginTop: 4 },
  progressTrack: {
    width: '70%',
    maxWidth: 220,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(92,125,38,0.15)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: Colors.primaryDark,
  },
  progressLabel: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 10,
    fontSize: 11.5,
  },
});

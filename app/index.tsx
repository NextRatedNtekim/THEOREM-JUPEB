// import { LinearGradient } from 'expo-linear-gradient';
// import { useRouter } from 'expo-router';
// import React, { useEffect, useRef, useState } from 'react';
// import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
// import { GlassBackground } from '../components/ui/GlassBackground';
// import { TheoremMark } from '../components/ui/TheoremMark';
// import { Colors, Gradients } from '../constants/colors';
// import { Typography } from '../constants/typography';
// import { isProfileComplete } from '../lib/session';
// import { useAuth } from '../store/AuthContext';
// import { useLocalSearchParams } from 'expo-router'; // add alongside your existing useRouter import
// /**
//  * DEV-ONLY SHORTCUT. Set to false to restore the real Splash ->
//  * Onboarding -> Auth flow.
//  */
// const DEV_SKIP_TO_TABS = false;



// export default function SplashScreen() {
//   const router = useRouter();
//   const { status, user } = useAuth();
//   const [animationDone, setAnimationDone] = useState(false);
//   const markScale = useRef(new Animated.Value(0.8)).current;
//   const markOpacity = useRef(new Animated.Value(0)).current;
//   const brandOpacity = useRef(new Animated.Value(0)).current;

//   useEffect(() => {
//     if (DEV_SKIP_TO_TABS) {
//       router.replace('/(tabs)');
//       return;
//     }

//     Animated.sequence([
//       Animated.parallel([
//         Animated.timing(markOpacity, { toValue: 1, duration: 500, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
//         Animated.timing(markScale, { toValue: 1, duration: 500, easing: Easing.out(Easing.back(1.2)), useNativeDriver: true }),
//       ]),
//       Animated.delay(300),
//       Animated.timing(brandOpacity, { toValue: 1, duration: 450, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
//       Animated.delay(700),
//     ]).start(() => setAnimationDone(true));
//   }, []);

//   // Waits for both the splash animation AND the real session-restore
//   // check before navigating anywhere, so a returning signed-in user is
//   // never flashed the onboarding/welcome screens while AsyncStorage is
//   // still being read.
//   useEffect(() => {
//     if (DEV_SKIP_TO_TABS) return;
//     if (!animationDone || status === 'loading') return;

//     let cancelled = false;
//     (async () => {
//       if (status === 'unauthenticated') {
//         router.replace('/onboarding');
//         return;
//       }
//       const complete = user ? await isProfileComplete(user.id) : false;
//       if (cancelled) return;
//       router.replace(complete ? '/(tabs)' : '/combination/track');
//     })();
//     return () => {
//       cancelled = true;
//     };
//   }, [animationDone, status, user]);

//   return (
//     <View style={styles.root}>
//       <GlassBackground variant="brand" />
//       <View style={styles.lightLayer}>
//         <Animated.View style={{ opacity: markOpacity, transform: [{ scale: markScale }] }}>
//           <TheoremMark size={80} variant="green" />
//         </Animated.View>
//       </View>

//       <Animated.View style={[StyleSheet.absoluteFill, { opacity: brandOpacity }]}>
//         <LinearGradient colors={[...Gradients.splash]} style={styles.gradientLayer}>
//           <View style={styles.lockup}>
//             <TheoremMark size={56} variant="white" />
//             <View>
//               <Text style={styles.wordmark}>THEOREM</Text>
//               <Text style={styles.tagline}>...turning aspirations into reality</Text>
//             </View>
//           </View>
//         </LinearGradient>
//       </Animated.View>
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   root: { flex: 1, backgroundColor: Colors.background },
//   lightLayer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
//   gradientLayer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
//   lockup: { flexDirection: 'row', alignItems: 'center', gap: 12 },
//   wordmark: { ...Typography.h2, color: Colors.white, letterSpacing: 1 },
//   tagline: { ...Typography.caption, color: Colors.white, opacity: 0.9 },
// });


import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router'; // CHANGED
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { GlassBackground } from '../components/ui/GlassBackground';
import { TheoremMark } from '../components/ui/TheoremMark';
import { Colors, Gradients } from '../constants/colors';
import { Typography } from '../constants/typography';
import { useAuth } from '../store/AuthContext';
import { isProfileComplete } from '../lib/session';


const DEV_SKIP_TO_TABS = false;

export default function SplashScreen() {
  const router = useRouter();
  const { status, user } = useAuth();
  const params = useLocalSearchParams<{ fast?: string }>(); // NEW
  const isFast = params.fast === '1'; // NEW

  const [animationDone, setAnimationDone] = useState(false);
  const markScale = useRef(new Animated.Value(0.8)).current;
  const markOpacity = useRef(new Animated.Value(0)).current;
  const brandOpacity = useRef(new Animated.Value(0)).current;
  const exitOpacity = useRef(new Animated.Value(1)).current; // NEW

  useEffect(() => {
    if (DEV_SKIP_TO_TABS) {
      router.replace('/(tabs)');
      return;
    }

    // CHANGED — branches on isFast
    const seq = isFast
      ? [
          Animated.timing(markOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
          Animated.timing(markScale, { toValue: 1, duration: 200, easing: Easing.out(Easing.ease), useNativeDriver: true }),
        ]
      : [
          Animated.parallel([
            Animated.timing(markOpacity, { toValue: 1, duration: 500, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
            Animated.timing(markScale, { toValue: 1, duration: 500, easing: Easing.out(Easing.back(1.2)), useNativeDriver: true }),
          ]),
          Animated.delay(300),
          Animated.timing(brandOpacity, { toValue: 1, duration: 450, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.delay(700),
        ];

    Animated.sequence(seq).start(() => setAnimationDone(true));
  }, [isFast]); // CHANGED — added isFast dependency

  // NEW — fade-out helper used instead of calling router.replace directly
  const navigateWithExit = (path: string) => {
    Animated.timing(exitOpacity, {
      toValue: 0,
      duration: 250,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(() => router.replace(path));
  };

  useEffect(() => {
    if (DEV_SKIP_TO_TABS) return;
    if (!animationDone || status === 'loading') return;

    let cancelled = false;
    (async () => {
      if (status === 'unauthenticated') {
        navigateWithExit('/onboarding'); // CHANGED — was router.replace
        return;
      }
      const complete = user ? await isProfileComplete(user.id) : false;
      if (cancelled) return;
      navigateWithExit(complete ? '/(tabs)' : '/combination/track'); // CHANGED
    })();
    return () => {
      cancelled = true;
    };
  }, [animationDone, status, user]);

  return (
    <Animated.View style={[styles.root, { opacity: exitOpacity }]}> {/* CHANGED — was plain View */}
      <GlassBackground variant="brand" />
      <View style={styles.lightLayer}>
        <Animated.View style={{ opacity: markOpacity, transform: [{ scale: markScale }] }}>
          <TheoremMark size={80} variant="green" />
        </Animated.View>
      </View>

      <Animated.View style={[StyleSheet.absoluteFill, { opacity: brandOpacity }]}>
        <LinearGradient colors={[...Gradients.splash]} style={styles.gradientLayer}>
          <View style={styles.lockup}>
            <TheoremMark size={56} variant="white" />
            <View>
              <Text style={styles.wordmark}>THEOREM</Text>
              <Text style={styles.tagline}>...turning aspirations into reality</Text>
            </View>
          </View>
        </LinearGradient>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  lightLayer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  gradientLayer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  lockup: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  wordmark: { ...Typography.h2, color: Colors.white, letterSpacing: 1 },
  tagline: { ...Typography.caption, color: Colors.white, opacity: 0.9 },
});
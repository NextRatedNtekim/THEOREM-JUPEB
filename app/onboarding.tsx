import React, { useRef, useState } from 'react';
import { View, Text, Image, FlatList, useWindowDimensions, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { PrimaryButton } from '../components/ui/PrimaryButton';
import { ProgressDots } from '../components/ui/ProgressDots';
import { GlassBackground } from '../components/ui/GlassBackground';
import { GlassSurface } from '../components/ui/GlassSurface';
import { OnboardingAssets } from '../constants/assets';
import { Colors } from '../constants/colors';
import { Typography } from '../constants/typography';
import { Layout, Spacing } from '../constants/spacing';
import { DEV_AUTO_SIGN_IN_EMAIL, DEV_AUTO_SIGN_IN_PASSWORD } from '../constants/devConfig';
import { useAuth } from '../store/AuthContext';
import { isProfileComplete, markOnboardingSeen } from '../lib/session';
import { supabase } from '../lib/supabase';

type Slide = { key: string; title: string; body: string; image?: any };

const SLIDES: Slide[] = [
  { key: 'practice-real-exam', title: 'Practice Like the Real Exam', body: 'Challenge yourself with timed CBT simulations designed to feel like the real thing. Choose your subjects, set your pace, and test your readiness.', image: (OnboardingAssets as any).slide1 },
  { key: 'track-progress', title: 'Track Your Progress', body: 'Get detailed performance insights, discover your weak areas, and know exactly what to focus on before exam day.', image: (OnboardingAssets as any).slide2 },
  { key: 'master-past-questions', title: 'Master Past Questions', body: "Practice real past questions from different years and subjects, understand the answers, and get familiar with the questions you're most likely to face.", image: (OnboardingAssets as any).slide3 },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const listRef = useRef<FlatList<Slide>>(null);
  const [index, setIndex] = useState(0);
  const [bypassing, setBypassing] = useState(false);
  const [bypassError, setBypassError] = useState<string | null>(null);
  const { signInWithEmail } = useAuth();
  const isLast = index === SLIDES.length - 1;

  const goTo = (i: number) => {
    listRef.current?.scrollToIndex({ index: i, animated: true });
    setIndex(i);
  };

  const finish = async () => {
    if (bypassing) return;
    markOnboardingSeen();
    // Dev-only: if a test account is configured, sign straight in with
    // it and skip the (auth) screens entirely — see constants/devConfig.
    if (DEV_AUTO_SIGN_IN_EMAIL && DEV_AUTO_SIGN_IN_PASSWORD) {
      setBypassing(true);
      setBypassError(null);
      const { error } = await signInWithEmail(DEV_AUTO_SIGN_IN_EMAIL, DEV_AUTO_SIGN_IN_PASSWORD);
      if (error) {
        setBypassError(`Dev auto-sign-in failed: ${error}`);
        setBypassing(false);
        return;
      }
      const { data } = await supabase.auth.getUser();
      const complete = data.user ? await isProfileComplete(data.user.id) : false;
      setBypassing(false);
      router.replace(complete ? '/(tabs)' : '/combination/track');
      return;
    }
    router.replace('/(auth)/welcome');
  };

  return (
    <View style={styles.root}>
      <GlassBackground variant="brand" />
      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(s) => s.key}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width }]}>
            <View style={styles.illustrationSlot}>
              {item.image ? (
                <Image source={item.image} style={styles.illustration} resizeMode="contain" />
              ) : (
                <GlassSurface borderRadius={24} style={styles.illustrationPlaceholder}>
                  <View />
                </GlassSurface>
              )}
            </View>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.body}>{item.body}</Text>
          </View>
        )}
      />

      <View style={styles.footer}>
        {bypassError ? <Text style={styles.bypassError}>{bypassError}</Text> : null}
        {isLast ? (
          <PrimaryButton label={bypassing ? 'Signing in…' : 'Get Started'} onPress={finish} loading={bypassing} />
        ) : (
          <View style={styles.navRow}>
            <Pressable onPress={finish} hitSlop={8} disabled={bypassing}>
              <Text style={styles.skip}>Skip</Text>
            </Pressable>
            <ProgressDots count={SLIDES.length} activeIndex={index} />
            <Pressable onPress={() => goTo(index + 1)} hitSlop={8}>
              <Text style={styles.next}>Next</Text>
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  slide: { flex: 1, paddingHorizontal: Layout.screenPadding, paddingTop: 80 },
  illustrationSlot: { height: 280, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.xl },
  illustration: { width: '100%', height: '100%' },
  illustrationPlaceholder: { width: '100%', height: '100%' },
  title: { ...Typography.h2, color: Colors.textPrimary, textAlign: 'center', marginBottom: Spacing.md },
  body: { ...Typography.body, color: Colors.textSecondary, textAlign: 'center' },
  footer: { paddingHorizontal: Layout.screenPadding, paddingBottom: Spacing.xxl },
  navRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  skip: { ...Typography.body, color: Colors.textSecondary },
  next: { ...Typography.body, color: Colors.textPrimary, fontWeight: '600' },
  bypassError: { ...Typography.bodySmall, color: Colors.error, textAlign: 'center', marginBottom: Spacing.sm },
});

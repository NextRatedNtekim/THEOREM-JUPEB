import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle } from 'react-native-svg';
import { Bell, Leaf, NotebookText, HelpCircle, FileText, ClipboardCheck, Crown } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassSurface } from '../../components/ui/GlassSurface';
import { GlassColors } from '../../constants/glass-colors';
import { useStreak } from '../../store/StreakContext';
import { usePremium } from '../../store/PremiumContext';
import { useStudentProfile } from '../../store/StudentProfileContext';
import { getSubjects } from '../../services/content';
import type { Subject } from '../../data/mockSubjects';

const RING_RADIUS = 24;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { streakDays, dailyGoalProgress } = useStreak();
  const { isPremium } = usePremium();
  const { subjectIds } = useStudentProfile();
  const [subjects, setSubjects] = useState<Subject[]>([]);

  useEffect(() => {
    getSubjects().then(setSubjects);
  }, []);

  // Personalized to the student's chosen combination — falls back to
  // the first subject in the full list if setup hasn't run (e.g. the
  // DEV_SKIP_TO_TABS shortcut).
  const continueSubject =
    subjects.find((s) => s.id === subjectIds[0]) ?? subjects[0];

  const ringOffset = RING_CIRCUMFERENCE * (1 - dailyGoalProgress);

  return (
    <View style={styles.root}>
      <GlassBackground />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 8 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greetingLabel}>Good morning</Text>
            {/* TODO: replace with real authenticated user's name */}
            <Text style={styles.greetingName}>Dennis</Text>
          </View>
          <GlassSurface borderRadius={16} style={styles.bellBtnSurface}>
            <Pressable style={styles.bellBtn}>
              <Bell size={19} color={GlassColors.ink} strokeWidth={2} />
              <View style={styles.bellDot} />
            </Pressable>
          </GlassSurface>
        </View>

        {/* Streak card — gradient + real blur */}
        <GlassSurface
          borderRadius={26}
          gradientColors={['rgba(159,203,46,0.55)', 'rgba(62,90,23,0.45)']}
          style={styles.streakCardSurface}
        >
          <View style={styles.streakCard}>
            <View>
              <Text style={styles.streakTag}>Study streak</Text>
              <Text style={styles.streakDays}>{streakDays} days</Text>
              <Text style={styles.streakSub}>Keep it going</Text>
            </View>
            <View style={styles.ring}>
              <View style={{ transform: [{ rotate: '-90deg' }] }}>
                <Svg width={56} height={56} viewBox="0 0 56 56">
                  <Circle cx={28} cy={28} r={RING_RADIUS} fill="none" stroke="rgba(23,52,4,0.18)" strokeWidth={5} />
                  <Circle
                    cx={28}
                    cy={28}
                    r={RING_RADIUS}
                    fill="none"
                    stroke="#173404"
                    strokeWidth={5}
                    strokeLinecap="round"
                    strokeDasharray={RING_CIRCUMFERENCE}
                    strokeDashoffset={ringOffset}
                  />
                </Svg>
              </View>
              <Text style={styles.ringPct}>{Math.round(dailyGoalProgress * 100)}%</Text>
            </View>
          </View>
        </GlassSurface>

        {/* Continue learning */}
        <View style={styles.sectionLabelRow}>
          <Text style={styles.sectionLabel}>Continue learning</Text>
          <Text style={styles.sectionLink}>View all</Text>
        </View>
        <GlassSurface tint="strong" borderRadius={24} style={styles.continueCard}>
          <View style={styles.continueTop}>
            <LinearGradient colors={[GlassColors.lime, GlassColors.forest2]} style={styles.subjectIcon}>
              <Leaf size={20} color="#173404" strokeWidth={2} />
            </LinearGradient>
            <View>
              <Text style={styles.continueTitle}>{continueSubject?.name ?? 'Pick your subjects'}</Text>
              <Text style={styles.continueSub}>
                {continueSubject ? 'Continue where you left off' : 'Finish combination setup to personalize this'}
              </Text>
            </View>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: '62%' }]} />
          </View>
          <Pressable style={styles.continueBtn}>
            <Text style={styles.continueBtnLabel}>Continue</Text>
          </Pressable>
        </GlassSurface>

        {/* Quick access */}
        <View style={styles.sectionLabelRow}>
          <Text style={styles.sectionLabel}>Quick access</Text>
          <Text style={styles.sectionLink}>View all</Text>
        </View>
        <View style={styles.quickGrid}>
          <QuickTile icon={NotebookText} label="Notes" onPress={() => router.push('/study-notes')} />
          <QuickTile
            icon={HelpCircle}
            label={'Practice\nquestions'}
            onPress={() => router.push('/practice-questions')}
          />
          <QuickTile icon={FileText} label={'Past\nquestions'} onPress={() => {}} />
          <QuickTile icon={ClipboardCheck} label={'CBT\npractice'} onPress={() => {}} />
        </View>

        {/* Premium banner — gradient + real blur. Hidden once Premium is active. */}
        {!isPremium && (
          <GlassSurface
            borderRadius={24}
            tint="dark"
            gradientColors={['rgba(18,20,15,0.55)', 'rgba(43,46,35,0.4)']}
            style={{ marginBottom: 8 }}
          >
            <View style={styles.premiumCard}>
              <View style={styles.premiumTop}>
                <LinearGradient colors={[GlassColors.lime, GlassColors.forest2]} style={styles.crownBadge}>
                  <Crown size={16} color="#173404" strokeWidth={2} />
                </LinearGradient>
                <Text style={styles.premiumTitle}>Upgrade to Premium</Text>
              </View>
              {/*
                Rewritten to match PRD section 13 V1 Premium scope (₦4,000
                / 9 months): premium notes, question banks, past-question
                packages, CBT resources. Removed "AI assistant" (PRD
                section 32: explicitly deferred to V2) and "university
                groups" (not in the PRD at all).
              */}
              <Text style={styles.premiumSub}>
                Unlock premium notes, question banks, past questions and CBT resources.
              </Text>
              <Pressable style={styles.premiumBtn} onPress={() => router.push('/premium/upgrade')}>
                <Text style={styles.premiumBtnLabel}>Upgrade now</Text>
              </Pressable>
            </View>
          </GlassSurface>
        )}
      </ScrollView>
    </View>
  );
}

function QuickTile({ icon: Icon, label, onPress }: { icon: any; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.quickTileWrap}>
      <GlassSurface borderRadius={20} style={styles.quickTile}>
        <View style={styles.quickIconWrap}>
          <Icon size={17} color={GlassColors.forest1} strokeWidth={2} />
        </View>
        <Text style={styles.quickLabel}>{label}</Text>
      </GlassSurface>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: GlassColors.offWhite },
  content: { paddingHorizontal: 20, paddingBottom: 130 },

  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, marginBottom: 8 },
  greetingLabel: { fontSize: 12.5, fontFamily: 'Manrope_600SemiBold', color: GlassColors.inkSoft, opacity: 0.65 },
  greetingName: { fontSize: 21, fontFamily: 'Manrope_800ExtraBold', color: GlassColors.ink, marginTop: 1 },
  bellBtnSurface: { width: 42, height: 42 },
  bellBtn: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  bellDot: { position: 'absolute', top: 9, right: 10, width: 7, height: 7, borderRadius: 4, backgroundColor: '#E24B4A', borderWidth: 1.5, borderColor: '#fff' },

  streakCardSurface: { marginBottom: 16 },
  streakCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 18 },
  streakTag: { fontSize: 11, fontFamily: 'Manrope_700Bold', color: GlassColors.ink, backgroundColor: 'rgba(255,255,255,0.55)', paddingHorizontal: 9, paddingVertical: 3, borderRadius: 20, marginBottom: 8, overflow: 'hidden' },
  streakDays: { fontSize: 20, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
  streakSub: { fontSize: 12, fontFamily: 'Manrope_600SemiBold', color: '#173404', opacity: 0.75, marginTop: 2 },
  ring: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
  ringPct: { position: 'absolute', fontSize: 12, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },

  sectionLabelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginHorizontal: 4, marginBottom: 10, marginTop: 4 },
  sectionLabel: { fontSize: 13, fontFamily: 'Manrope_700Bold', color: GlassColors.ink },
  sectionLink: { fontSize: 11.5, fontFamily: 'Manrope_600SemiBold', color: GlassColors.forest1, opacity: 0.8 },

  continueCard: { padding: 18, marginBottom: 20 },
  continueTop: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  subjectIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  continueTitle: { fontSize: 15, fontFamily: 'Manrope_800ExtraBold', color: GlassColors.ink },
  continueSub: { fontSize: 12, fontFamily: 'Manrope_600SemiBold', color: GlassColors.inkSoft, opacity: 0.7, marginTop: 1 },
  progressTrack: { height: 6, borderRadius: 10, backgroundColor: 'rgba(43,46,35,0.12)', overflow: 'hidden', marginBottom: 14 },
  progressFill: { height: '100%', borderRadius: 10, backgroundColor: GlassColors.forest2 },
  continueBtn: { width: '100%', paddingVertical: 12, borderRadius: 16, alignItems: 'center', backgroundColor: GlassColors.lime },
  continueBtnLabel: { fontSize: 14, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },

  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20, justifyContent: 'space-between' },
  quickTileWrap: { width: '23%' },
  quickTile: { paddingVertical: 14, paddingHorizontal: 4, alignItems: 'center' },
  quickIconWrap: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.55)', marginBottom: 8 },
  quickLabel: { fontSize: 10.5, fontFamily: 'Manrope_700Bold', color: GlassColors.ink, textAlign: 'center', lineHeight: 13 },

  premiumCard: { padding: 18 },
  premiumTop: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 },
  crownBadge: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  premiumTitle: { fontSize: 15, fontFamily: 'Manrope_800ExtraBold', color: '#fff' },
  premiumSub: { fontSize: 12, fontFamily: 'Manrope_600SemiBold', color: 'rgba(255,255,255,0.7)', marginBottom: 14 },
  premiumBtn: { paddingVertical: 10, paddingHorizontal: 18, borderRadius: 14, alignSelf: 'flex-start', backgroundColor: GlassColors.lime },
  premiumBtnLabel: { fontSize: 13, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
});

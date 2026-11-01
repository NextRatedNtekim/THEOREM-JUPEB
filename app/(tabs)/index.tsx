import React, { useMemo } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle } from 'react-native-svg';
import { Atom, BookOpen, Bell, Calculator, Crown, FlaskConical, Flame, Leaf } from 'lucide-react-native';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassSurface } from '../../components/ui/GlassSurface';
import { Avatar } from '../../components/ui/Avatar';
import { HomeSkeleton } from '../../components/ui/Skeleton';
import { useTheme } from '../../store/ThemeContext';
import { useStudentProfile } from '../../store/StudentProfileContext';
import { usePremium } from '../../store/PremiumContext';
import { useCbtHistory } from '../../store/CbtHistoryContext';
import { useNotifications } from '../../store/NotificationsContext';
import { useSubjects } from '../../hooks/useSubjects';
import { resolveSubjects } from '../../services/content';
import { computeStreak } from '../../lib/streak';

const SUBJECT_ICONS: Record<string, typeof Leaf> = { BIO: Leaf, CHE: FlaskConical, PHY: Atom, MAT: Calculator };

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

function daysAgoLabel(ts: number) {
  const days = Math.floor((Date.now() - ts) / 86_400_000);
  return days <= 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`;
}

/** Circular progress (the weekly-activity ring on the streak card). */
function Ring({ percent, size = 64, stroke = 7, color, track, label }: { percent: number; size?: number; stroke?: number; color: string; track: string; label: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel={`${label}: ${percent}%`}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${c}`}
          strokeDashoffset={c * (1 - percent / 100)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <Text style={{ fontSize: 13, fontFamily: 'Manrope_800ExtraBold', color }}>{percent}%</Text>
    </View>
  );
}

/**
 * Home — Liquid Glass redesign (PDF screen 01).
 *
 * Every number on this screen is real: the streak and weekly ring come from
 * the days the student submitted a CBT; "Continue learning" is their most
 * recent practice (or their first subject if they haven't practised yet);
 * the upgrade card only shows for non-premium accounts. The old "Quick
 * access" grid is gone — its replacement (Flashcards + Tips) is pending
 * client approval, so nothing stands in for it yet.
 */
export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, scheme } = useTheme();
  const { displayName, avatarUrl, setAvatarUrl, subjectIds, loading: profileLoading } = useStudentProfile();
  const { subjects, loading: subjectsLoading } = useSubjects();
  const { isPremium } = usePremium();
  const { entries, loading: historyLoading } = useCbtHistory();
  const { unreadCount } = useNotifications();

  const { streak, todayDone, weekActive } = useMemo(() => computeStreak(entries.map((e) => e.completedAt)), [entries]);
  const weekPercent = Math.round((weekActive / 7) * 100);

  const mySubjects = resolveSubjects(subjectIds, subjects);
  const last = entries[0];
  const lastSubject = last && last.subjectNames[0] !== 'Mixed subjects' ? mySubjects.find((s) => s.name === last.subjectNames[0]) : undefined;
  const focus = lastSubject ?? mySubjects[0];
  const FocusIcon = (focus && SUBJECT_ICONS[focus.code]) || BookOpen;

  const firstName = displayName?.split(' ')[0] ?? 'there';
  const initials = (displayName ?? '?').split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  const loading = (profileLoading || subjectsLoading) && !focus;

  const streakLine = todayDone ? "You've practised today — nice work." : streak > 0 ? 'Practise today to keep it going.' : 'Take a CBT to start your streak.';
  const onGreenText = '#0E1B03';

  return (
    <View style={[styles.root, { backgroundColor: colors.offWhite }]}>
      <GlassBackground />
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 14, paddingBottom: 150 + insets.bottom }]} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Avatar avatarUrl={avatarUrl} initials={initials} size={44} onUploaded={setAvatarUrl} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.hello, { color: colors.inkSoft }]}>{greeting()}</Text>
            <View style={styles.nameRow}>
              <Text style={[styles.name, { color: colors.ink }]} numberOfLines={1}>
                {firstName}
              </Text>
              {isPremium && (
                <View style={[styles.premiumPill, { backgroundColor: colors.lime }]}>
                  <Crown size={11} color={colors.onLime} strokeWidth={2.4} />
                  <Text style={[styles.premiumLabel, { color: colors.onLime }]}>Premium</Text>
                </View>
              )}
            </View>
          </View>
          <Pressable onPress={() => router.push('/notifications')} accessibilityLabel="Notifications" style={styles.bellWrap}>
            <GlassSurface borderRadius={16} tint="strong" style={styles.bell}>
              <View style={styles.bellInner}>
                <Bell size={19} color={colors.ink} strokeWidth={2} />
                {unreadCount > 0 && <View style={styles.bellDot} />}
              </View>
            </GlassSurface>
          </Pressable>
        </View>

        {loading ? (
          <HomeSkeleton />
        ) : (
          <>
            {/* Study streak */}
            <GlassSurface borderRadius={24} gradientColors={['rgba(159,203,46,0.78)', 'rgba(110,154,44,0.55)']} style={styles.block}>
              <View style={styles.streakRow}>
                <View style={{ flex: 1 }}>
                  <View style={styles.streakPill}>
                    <Flame size={12} color={onGreenText} strokeWidth={2.4} />
                    <Text style={[styles.streakPillLabel, { color: onGreenText }]}>Study streak</Text>
                  </View>
                  <Text style={[styles.streakNumber, { color: onGreenText }]}>
                    {streak} {streak === 1 ? 'day' : 'days'}
                  </Text>
                  <Text style={[styles.streakSub, { color: onGreenText }]}>{streakLine}</Text>
                </View>
                <View style={{ alignItems: 'center', gap: 3 }}>
                  <Ring percent={weekPercent} color={onGreenText} track="rgba(14,27,3,0.18)" label="Active days this week" />
                  <Text style={[styles.ringCaption, { color: onGreenText }]}>{weekActive}/7 this week</Text>
                </View>
              </View>
            </GlassSurface>

            {/* Continue learning */}
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.ink }]}>Continue learning</Text>
              <Pressable onPress={() => router.push('/(tabs)/library')} hitSlop={8}>
                <Text style={[styles.viewAll, { color: colors.forest2 }]}>View all</Text>
              </Pressable>
            </View>
            <GlassSurface borderRadius={24} tint="strong" style={styles.block}>
              <View style={styles.continueBody}>
                <View style={styles.continueTop}>
                  <LinearGradient colors={['#C8F24A', '#8FBF2A']} style={styles.subjectTile}>
                    <FocusIcon size={24} color={colors.onLime} strokeWidth={2} />
                  </LinearGradient>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.subjectName, { color: colors.ink }]} numberOfLines={1}>
                      {focus?.name ?? 'Your subjects'}
                    </Text>
                    <Text style={[styles.subjectSub, { color: colors.inkSoft }]} numberOfLines={2}>
                      {last ? `Last practice ${daysAgoLabel(last.completedAt)} · scored ${last.scorePercent}%` : mySubjects.length > 1 ? `+ ${mySubjects.length - 1} more subjects` : 'Pick a section and start reading'}
                    </Text>
                  </View>
                </View>
                {last && (
                  <View style={[styles.track, { backgroundColor: colors.skeleton }]} accessibilityLabel={`Last score ${last.scorePercent}%`}>
                    <LinearGradient colors={['#8FBF2A', '#C8F24A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.trackFill, { width: `${Math.max(4, last.scorePercent)}%` }]} />
                  </View>
                )}
                <Pressable onPress={() => router.push(last ? '/(tabs)/cbt' : '/(tabs)/library')} accessibilityRole="button">
                  <LinearGradient colors={['#C8F24A', '#9CCB2A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.primaryBtn}>
                    <Text style={[styles.primaryLabel, { color: colors.onLime }]}>{last ? 'Continue practising' : 'Start studying'}</Text>
                  </LinearGradient>
                </Pressable>
              </View>
            </GlassSurface>

            {/* Upgrade — only for free accounts */}
            {!isPremium && (
              <GlassSurface borderRadius={24} tint="dark" style={styles.block}>
                <View style={styles.upgradeBody}>
                  <View style={styles.upgradeTop}>
                    <LinearGradient colors={['#C8F24A', '#8FBF2A']} style={styles.upgradeTile}>
                      <Crown size={18} color={colors.onLime} strokeWidth={2.2} />
                    </LinearGradient>
                    <Text style={styles.upgradeTitle}>Upgrade to premium</Text>
                  </View>
                  <Text style={styles.upgradeText}>Unlock every section&apos;s notes and questions, plus the full JUPEB exam simulation.</Text>
                  <Pressable onPress={() => router.push('/premium/upgrade')} accessibilityRole="button" style={styles.upgradeBtn}>
                    <Text style={[styles.upgradeBtnLabel, { color: colors.onLime }]}>Upgrade now</Text>
                  </Pressable>
                </View>
              </GlassSurface>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 16 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  hello: { fontSize: 13, fontFamily: 'Manrope_600SemiBold' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { fontSize: 24, fontFamily: 'Manrope_800ExtraBold', flexShrink: 1 },
  premiumPill: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  premiumLabel: { fontSize: 10.5, fontFamily: 'Manrope_800ExtraBold' },
  bellWrap: {},
  bell: { width: 44, height: 44 },
  bellInner: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  bellDot: { position: 'absolute', top: 11, right: 12, width: 8, height: 8, borderRadius: 4, backgroundColor: '#E5484D' },
  block: {},
  streakRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 18 },
  streakPill: { flexDirection: 'row', alignSelf: 'flex-start', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.55)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  streakPillLabel: { fontSize: 11.5, fontFamily: 'Manrope_800ExtraBold' },
  streakNumber: { fontSize: 30, fontFamily: 'Manrope_800ExtraBold', marginTop: 8 },
  streakSub: { fontSize: 12.5, fontFamily: 'Manrope_700Bold', opacity: 0.85, marginTop: 1 },
  ringCaption: { fontSize: 10.5, fontFamily: 'Manrope_700Bold', opacity: 0.8 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4, marginBottom: -4 },
  sectionTitle: { fontSize: 16, fontFamily: 'Manrope_800ExtraBold' },
  viewAll: { fontSize: 13, fontFamily: 'Manrope_700Bold' },
  continueBody: { padding: 18, gap: 14 },
  continueTop: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  subjectTile: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  subjectName: { fontSize: 17, fontFamily: 'Manrope_800ExtraBold' },
  subjectSub: { fontSize: 12.5, fontFamily: 'Manrope_600SemiBold', marginTop: 2, lineHeight: 17 },
  track: { height: 7, borderRadius: 4, overflow: 'hidden' },
  trackFill: { height: '100%', borderRadius: 4 },
  primaryBtn: { height: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  primaryLabel: { fontSize: 15, fontFamily: 'Manrope_800ExtraBold' },
  upgradeBody: { padding: 18, gap: 12 },
  upgradeTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  upgradeTile: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  upgradeTitle: { fontSize: 17, fontFamily: 'Manrope_800ExtraBold', color: '#FFFFFF' },
  upgradeText: { fontSize: 13, fontFamily: 'Manrope_600SemiBold', color: 'rgba(255,255,255,0.88)', lineHeight: 19 },
  upgradeBtn: { alignSelf: 'flex-start', backgroundColor: '#C8F24A', borderRadius: 14, paddingHorizontal: 20, paddingVertical: 11 },
  upgradeBtnLabel: { fontSize: 13.5, fontFamily: 'Manrope_800ExtraBold' },
});

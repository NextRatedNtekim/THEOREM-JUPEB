import React, { useEffect, useRef } from 'react';
import { View, Text, Pressable, StyleSheet, Animated, Easing } from 'react-native';
import { useRouter } from 'expo-router';
import { X } from 'lucide-react-native';
import Svg, { Circle } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassSurface } from '../../components/ui/GlassSurface';
import { useTheme } from '../../store/ThemeContext';
import { useCbtSession } from '../../store/CbtSessionContext';
import { useAuth } from '../../store/AuthContext';
import { useStudentProfile } from '../../store/StudentProfileContext';

const RING_RADIUS = 68;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export default function CbtResultsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { session, resetSession } = useCbtSession();
  const { email } = useAuth();
  const { displayName } = useStudentProfile();
  const fillAnim = useRef(new Animated.Value(0)).current;

  const resolvedName = displayName || (email ? email.split('@')[0] : 'there');
  // The server's graded score is the source of truth.
  const correct = session ? (session.score ?? session.answers.filter((a, i) => a === session.questions[i].correctIndex).length) : 0;
  const skipped = session ? session.answers.filter((a) => a === null).length : 0;
  const incorrect = session ? session.questions.length - correct - skipped : 0;
  const percent = session && session.questions.length > 0 ? Math.round((correct / session.questions.length) * 100) : 0;
  const subjectNames = session ? Array.from(new Set(session.questions.map((q) => q.subjectName))).join(', ') : '';
  const timeUsedSeconds = session && session.submittedAt ? Math.round((session.submittedAt - session.startedAt) / 1000) : 0;
  const timeUsedLabel = session?.config.untimed
    ? `${Math.floor(timeUsedSeconds / 60)}m ${timeUsedSeconds % 60}s`
    : `${Math.floor(timeUsedSeconds / 60)}m ${timeUsedSeconds % 60}s of ${Math.floor((session?.timeLimitSeconds ?? 0) / 60)}m`;
  const dateLabel = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

  useEffect(() => {
    Animated.timing(fillAnim, { toValue: percent / 100, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [percent]);

  const ringOffset = fillAnim.interpolate({ inputRange: [0, 1], outputRange: [RING_CIRCUMFERENCE, 0] });

  if (!session) {
    return (
      <View style={[styles.root, { backgroundColor: colors.offWhite }]}>
        <GlassBackground />
        <View style={styles.emptyState}>
          <Text style={[styles.emptyText, { color: colors.inkSoft }]}>No results to show yet.</Text>
          <Pressable style={[styles.emptyBtn, { backgroundColor: colors.lime }]} onPress={() => router.replace('/(tabs)/cbt')}>
            <Text style={styles.emptyBtnLabel}>Go to CBT</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.offWhite }]}>
      <GlassBackground />
      <View style={[styles.topbar, { paddingTop: insets.top + 14 }]}>
        <Pressable style={styles.closeBtn} onPress={() => router.replace('/(tabs)/cbt')}>
          <X size={18} color={colors.ink} strokeWidth={2} />
        </Pressable>
        <Text style={[styles.topbarTitle, { color: colors.ink }]}>Results</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.content}>
        <View style={styles.ringWrap}>
          <View style={{ transform: [{ rotate: '-90deg' }] }}>
            <Svg width={160} height={160} viewBox="0 0 160 160">
              <Circle cx={80} cy={80} r={RING_RADIUS} fill="none" stroke="rgba(43,46,35,0.1)" strokeWidth={10} />
              <AnimatedCircle cx={80} cy={80} r={RING_RADIUS} fill="none" stroke={colors.lime} strokeWidth={10} strokeLinecap="round" strokeDasharray={RING_CIRCUMFERENCE} strokeDashoffset={ringOffset} />
            </Svg>
          </View>
          <View style={styles.ringCenter}>
            <Text style={[styles.ringPct, { color: colors.ink }]}>{percent}%</Text>
            <Text style={[styles.ringSub, { color: colors.inkSoft }]}>{correct} / {session.questions.length} correct</Text>
          </View>
        </View>

        <Text style={[styles.niceWork, { color: colors.ink }]}>Nice work, {resolvedName}!</Text>
        <Text style={[styles.sessionMeta, { color: colors.inkSoft }]}>{subjectNames} · {session.config.mode === 'exam' ? 'Exam Simulation' : 'Practice CBT'}{session.config.local ? ' · Offline — saves to your history when you reconnect' : ''}</Text>

        <View style={styles.statsRow}>
          <StatBox value={correct} label="Correct" color={colors.forest1} colors={colors} />
          <StatBox value={incorrect} label="Incorrect" color="#E24B4A" colors={colors} />
          <StatBox value={skipped} label="Skipped" color={colors.inkSoft} colors={colors} />
        </View>

        <GlassSurface borderRadius={18} style={{ width: '100%' }}>
          <View style={styles.detailCard}>
            <DetailRow label="Time used" value={timeUsedLabel} colors={colors} />
            <DetailRow label="Subjects" value={subjectNames} colors={colors} />
            <DetailRow label="Date" value={dateLabel} last colors={colors} />
          </View>
        </GlassSurface>
      </View>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 20 }]}>
        <Pressable style={[styles.primaryBtn, { backgroundColor: colors.lime }]} onPress={() => router.push('/cbt/review')}>
          <Text style={styles.primaryLabel}>Review answers</Text>
        </Pressable>
        <Pressable style={styles.secondaryBtn} onPress={() => { resetSession(); router.replace('/(tabs)/cbt'); }}>
          <Text style={[styles.secondaryLabel, { color: colors.ink }]}>Back to CBT</Text>
        </Pressable>
      </View>
    </View>
  );
}

function StatBox({ value, label, color, colors }: { value: number; label: string; color: string; colors: any }) {
  return (
    <GlassSurface borderRadius={16} style={styles.statBox}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: colors.inkSoft }]}>{label}</Text>
    </GlassSurface>
  );
}

function DetailRow({ label, value, last, colors }: { label: string; value: string; last?: boolean; colors: any }) {
  return (
    <View style={[styles.detailRow, !last && styles.detailRowBorder]}>
      <Text style={[styles.detailLabel, { color: colors.inkSoft }]}>{label}</Text>
      <Text style={[styles.detailValue, { color: colors.ink }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
  emptyText: { fontSize: 13, fontFamily: 'Manrope_600SemiBold', marginBottom: 16 },
  emptyBtn: { borderRadius: 14, paddingHorizontal: 20, paddingVertical: 12 },
  emptyBtnLabel: { fontSize: 13, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
  topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 10 },
  closeBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  topbarTitle: { fontSize: 17, fontFamily: 'Manrope_800ExtraBold' },
  content: { flex: 1, alignItems: 'center', paddingHorizontal: 24, paddingTop: 10 },
  ringWrap: { width: 160, height: 160, alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  ringCenter: { position: 'absolute', alignItems: 'center' },
  ringPct: { fontSize: 34, fontFamily: 'Manrope_800ExtraBold' },
  ringSub: { fontSize: 12, fontFamily: 'Manrope_600SemiBold', opacity: 0.6, marginTop: 2 },
  niceWork: { fontSize: 18, fontFamily: 'Manrope_800ExtraBold', marginBottom: 4 },
  sessionMeta: { fontSize: 12.5, fontFamily: 'Manrope_600SemiBold', opacity: 0.6, marginBottom: 20 },
  statsRow: { flexDirection: 'row', gap: 10, width: '100%', marginBottom: 16 },
  statBox: { flex: 1, paddingVertical: 16, alignItems: 'center' },
  statValue: { fontSize: 22, fontFamily: 'Manrope_800ExtraBold' },
  statLabel: { fontSize: 11, fontFamily: 'Manrope_600SemiBold', opacity: 0.6, marginTop: 2 },
  detailCard: { padding: 16 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10 },
  detailRowBorder: { borderBottomWidth: 1, borderBottomColor: 'rgba(43,46,35,0.08)' },
  detailLabel: { fontSize: 12.5, fontFamily: 'Manrope_600SemiBold', opacity: 0.7 },
  detailValue: { fontSize: 12.5, fontFamily: 'Manrope_800ExtraBold' },
  footer: { paddingHorizontal: 24, paddingTop: 12, gap: 10 },
  primaryBtn: { borderRadius: 18, paddingVertical: 16, alignItems: 'center' },
  primaryLabel: { fontSize: 14.5, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
  secondaryBtn: { borderRadius: 18, paddingVertical: 16, alignItems: 'center' },
  secondaryLabel: { fontSize: 14, fontFamily: 'Manrope_700Bold' },
});

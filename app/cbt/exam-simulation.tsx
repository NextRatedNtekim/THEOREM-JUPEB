import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronLeft, GraduationCap, Check, Shuffle, TimerOff } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassColors } from '../../constants/glass-colors';
import { resolveSubjects } from '../../services/content';
import { useSubjects } from '../../hooks/useSubjects';
import { ApiError, errorMessage } from '../../lib/api';
import { useCbtSession } from '../../store/CbtSessionContext';
import { usePremium } from '../../store/PremiumContext';
import { useStudentProfile } from '../../store/StudentProfileContext';

const EXAM_SUBJECT_COUNT = 3;
const EXAM_QUESTION_COUNT = 50;
const EXAM_MINUTES = 40;

export default function ExamSimulationScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { startSession } = useCbtSession();
  const { isPremium } = usePremium();
  const { subjectIds: chosenSubjectIds } = useStudentProfile();
  // Live subjects from the CMS; default = the student's own 3-subject combination.
  const { subjects } = useSubjects();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    if (selectedIds.length > 0 || subjects.length === 0) return;
    const mine = resolveSubjects(chosenSubjectIds, subjects).map((s) => s.id);
    setSelectedIds((mine.length === EXAM_SUBJECT_COUNT ? mine : subjects.slice(0, EXAM_SUBJECT_COUNT).map((s) => s.id)));
  }, [subjects, chosenSubjectIds, selectedIds.length]);

  const toggleSubject = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((s) => s !== id);
      if (prev.length >= EXAM_SUBJECT_COUNT) return prev;
      return [...prev, id];
    });
  };

  const handleBegin = async () => {
    // CBT is Premium only: free students are sent to upgrade (the server enforces this too).
    if (!isPremium) {
      router.push('/premium/upgrade');
      return;
    }
    if (selectedIds.length !== EXAM_SUBJECT_COUNT || starting) return;
    setStarting(true);
    try {
      // The simulation draws authentic PAST questions (never practice ones).
      const actualCount = await startSession({
        mode: 'exam',
        subjectIds: selectedIds,
        requestedQuestionCount: EXAM_QUESTION_COUNT,
        timeLimitMinutes: EXAM_MINUTES,
      });
      if (actualCount < EXAM_QUESTION_COUNT) {
        Alert.alert(
          'Fewer questions available',
          `Only ${actualCount} past question${actualCount === 1 ? '' : 's'} are available for these subjects right now. Starting with ${actualCount}.`,
          [{ text: 'Begin', onPress: () => router.push('/cbt/active') }]
        );
        return;
      }
      router.push('/cbt/active');
    } catch (e) {
      if (e instanceof ApiError && e.isPremiumRequired) router.push('/premium/upgrade');
      else if (e instanceof ApiError && e.status === 400) {
        Alert.alert('No past questions yet', 'These subjects don\u2019t have published past questions yet.');
      } else if (e instanceof ApiError && e.isOffline) {
        Alert.alert('Internet needed', 'The exam simulation uses the official past-question set and needs an internet connection. Practice CBT works offline from downloaded sections.');
      } else Alert.alert('Could not start the exam', errorMessage(e));
    } finally {
      setStarting(false);
    }
  };

  return (
    <View style={styles.root}>
      <GlassBackground variant="dark" />
      <View style={[styles.topbar, { paddingTop: insets.top + 14 }]}>
        <Pressable style={styles.backBtn} onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/cbt'))}>
          <ChevronLeft size={18} color="#fff" strokeWidth={2} />
        </Pressable>
        <Text style={styles.topbarTitle}>JUPEB exam simulation</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.iconWrap}>
          <LinearGradient colors={[GlassColors.lime, GlassColors.forest2]} style={styles.icon}>
            <GraduationCap size={28} color="#173404" strokeWidth={2} />
          </LinearGradient>
        </View>
        <Text style={styles.title}>The real exam experience</Text>
        <Text style={styles.subtitle}>A fixed-format mock exam that mirrors the official JUPEB structure — no shortcuts, no pausing.</Text>

        <View style={styles.statsRow}>
          <StatChip value={EXAM_SUBJECT_COUNT} label="SUBJECTS" />
          <StatChip value={EXAM_QUESTION_COUNT} label="QUESTIONS" />
          <StatChip value={EXAM_MINUTES} label="MINUTES" />
        </View>

        <Text style={styles.sectionLabel}>CHOOSE YOUR {EXAM_SUBJECT_COUNT} SUBJECTS</Text>
        <View style={styles.chipGrid}>
          {subjects.map((subject) => {
            const selected = selectedIds.includes(subject.id);
            return (
              <Pressable key={subject.id} onPress={() => toggleSubject(subject.id)}>
                <View style={[styles.chip, selected && styles.chipActive]}>
                  {selected && <Check size={13} color="#173404" strokeWidth={2.5} />}
                  <Text style={[styles.chipLabel, selected && styles.chipLabelActive]}>{subject.name}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.notesCard}>
          <View style={styles.noteRow}>
            <Shuffle size={14} color="rgba(255,255,255,0.6)" strokeWidth={2} />
            <Text style={styles.noteText}>Questions are randomized — no two attempts are the same</Text>
          </View>
          <View style={styles.noteRow}>
            <TimerOff size={14} color="rgba(255,255,255,0.6)" strokeWidth={2} />
            <Text style={styles.noteText}>There is no pause — the timer runs until submission or expiry</Text>
          </View>
        </View>

        <Pressable style={[styles.beginBtn, isPremium && selectedIds.length !== EXAM_SUBJECT_COUNT && { opacity: 0.5 }]} disabled={isPremium && (selectedIds.length !== EXAM_SUBJECT_COUNT || starting)} onPress={handleBegin}>
          <Text style={styles.beginLabel}>{!isPremium ? 'Unlock exam simulation with Premium' : starting ? 'Starting…' : 'Begin exam simulation'}</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

function StatChip({ value, label }: { value: number; label: string }) {
  return (
    <View style={styles.statChip}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0B0D08' },
  topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 10 },
  backBtn: { width: 40, height: 40, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  topbarTitle: { fontSize: 16, fontFamily: 'Manrope_800ExtraBold', color: '#fff' },
  content: { paddingHorizontal: 24, paddingBottom: 60, alignItems: 'center' },
  iconWrap: { marginTop: 10, marginBottom: 16 },
  icon: { width: 64, height: 64, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 19, fontFamily: 'Manrope_800ExtraBold', color: '#fff', marginBottom: 8 },
  subtitle: { fontSize: 13, fontFamily: 'Manrope_600SemiBold', color: 'rgba(255,255,255,0.6)', textAlign: 'center', lineHeight: 19, marginBottom: 22, maxWidth: 290 },
  statsRow: { flexDirection: 'row', gap: 10, width: '100%', marginBottom: 24 },
  statChip: { flex: 1, backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 16, paddingVertical: 14, alignItems: 'center' },
  statValue: { fontSize: 18, fontFamily: 'Manrope_800ExtraBold', color: '#fff' },
  statLabel: { fontSize: 9.5, fontFamily: 'Manrope_700Bold', color: 'rgba(255,255,255,0.4)', marginTop: 3, letterSpacing: 0.4 },
  sectionLabel: { alignSelf: 'flex-start', fontSize: 11, fontFamily: 'Manrope_700Bold', color: 'rgba(255,255,255,0.4)', marginBottom: 10, letterSpacing: 0.4 },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, width: '100%', marginBottom: 20 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 11, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.08)' },
  chipActive: { backgroundColor: GlassColors.lime },
  chipLabel: { fontSize: 13, fontFamily: 'Manrope_700Bold', color: 'rgba(255,255,255,0.7)' },
  chipLabelActive: { color: '#173404' },
  notesCard: { width: '100%', backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 16, padding: 16, gap: 12, marginBottom: 22 },
  noteRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  noteText: { flex: 1, fontSize: 12, fontFamily: 'Manrope_600SemiBold', color: 'rgba(255,255,255,0.65)', lineHeight: 17 },
  beginBtn: { width: '100%', backgroundColor: GlassColors.lime, borderRadius: 18, paddingVertical: 16, alignItems: 'center' },
  beginLabel: { fontSize: 14.5, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
});

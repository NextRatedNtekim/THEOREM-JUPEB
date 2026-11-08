import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Check, Minus, Plus, Clock, GraduationCap, ChevronRight, History, Lock } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassSurface } from '../../components/ui/GlassSurface';
import { useTheme } from '../../store/ThemeContext';
import { resolveSubjects } from '../../services/content';
import { useSubjects } from '../../hooks/useSubjects';
import { ApiError, errorMessage } from '../../lib/api';
import { ErrorState, LoadingState } from '../../components/ui/AsyncState';
import { useCbtSession } from '../../store/CbtSessionContext';
import { useStudentProfile } from '../../store/StudentProfileContext';
import { usePremium } from '../../store/PremiumContext';

const MAX_SUBJECTS = 3;
const MIN_QUESTIONS = 1;
const MAX_QUESTIONS = 50;

export default function CbtSetupScreen() {
  const router = useRouter();
  const { isPremium } = usePremium();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { startSession } = useCbtSession();
  const { subjectIds: chosenSubjectIds } = useStudentProfile();

  // Live subjects from the CMS. Default selection = the student's own combination.
  const { subjects, loading, error, reload } = useSubjects();
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>([]);
  const [numQuestions, setNumQuestions] = useState(40);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    if (selectedSubjectIds.length > 0 || subjects.length === 0) return;
    const mine = resolveSubjects(chosenSubjectIds, subjects).map((s) => s.id);
    setSelectedSubjectIds((mine.length > 0 ? mine : subjects.slice(0, 2).map((s) => s.id)).slice(0, MAX_SUBJECTS));
  }, [subjects, chosenSubjectIds, selectedSubjectIds.length]);

  const toggleSubject = (id: string) => {
    setSelectedSubjectIds((prev) => {
      if (prev.includes(id)) return prev.filter((s) => s !== id);
      if (prev.length >= MAX_SUBJECTS) return prev;
      return [...prev, id];
    });
  };

  const adjustQuestions = (delta: number) => setNumQuestions((n) => Math.min(MAX_QUESTIONS, Math.max(MIN_QUESTIONS, n + delta)));

  const handleStart = async () => {
    // CBT is Premium only: free students are sent to upgrade (the server enforces this too).
    if (!isPremium) {
      router.push('/premium/upgrade');
      return;
    }
    if (selectedSubjectIds.length === 0 || starting) return;
    setStarting(true);
    try {
      // Practice CBT draws THEOREM practice questions; the server picks
      // them, times the attempt and later grades it.
      const actualCount = await startSession({
        mode: 'practice',
        subjectIds: selectedSubjectIds,
        requestedQuestionCount: numQuestions,
        timeLimitMinutes: numQuestions,
      });
      if (actualCount < numQuestions) {
        Alert.alert(
          'Fewer questions available',
          `Only ${actualCount} practice question${actualCount === 1 ? '' : 's'} are available for these subjects right now. Starting with ${actualCount}.`,
          [{ text: 'Start', onPress: () => router.push('/cbt/active') }]
        );
        return;
      }
      router.push('/cbt/active');
    } catch (e) {
      if (e instanceof ApiError && e.isPremiumRequired) router.push('/premium/upgrade');
      else if (e instanceof ApiError && e.status === 400) {
        Alert.alert('No practice questions yet', 'These subjects don\u2019t have published practice questions yet.');
      } else if (e instanceof ApiError && e.isOffline) {
        Alert.alert(
          "You're offline",
          'Practice CBT works offline from the sections you have downloaded. While online, open Library → Download Center and download the sections for these subjects, then try again. If you downloaded them more than a week ago, connect once to renew offline access.'
        );
      } else Alert.alert('Could not start the exam', errorMessage(e));
    } finally {
      setStarting(false);
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.offWhite }]}>
      <GlassBackground />
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 20 }]} showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <Text style={[styles.h1, { color: colors.ink }]}>Practice CBT</Text>
          <Pressable style={[styles.historyBtn, { backgroundColor: 'rgba(159,203,46,0.28)' }]} onPress={() => router.push('/cbt/history')}>
            <History size={16} color={colors.forest1} strokeWidth={2} />
            <Text style={[styles.historyBtnLabel, { color: colors.forest1 }]}>History</Text>
          </Pressable>
        </View>

        {loading && subjects.length === 0 ? (
          <LoadingState />
        ) : error && subjects.length === 0 ? (
          <ErrorState message={error} onRetry={reload} />
        ) : (
          <>
            <Text style={[styles.sectionLabel, { color: colors.inkSoft }]}>SUBJECTS (UP TO {MAX_SUBJECTS})</Text>
            <View style={styles.chipGrid}>
              {subjects.map((subject) => {
                const selected = selectedSubjectIds.includes(subject.id);
                return (
                  <Pressable key={subject.id} onPress={() => toggleSubject(subject.id)}>
                    {selected ? (
                      <View style={[styles.chipActive, { backgroundColor: colors.lime }]}>
                        <Check size={13} color="#173404" strokeWidth={2.5} />
                        <Text style={styles.chipActiveLabel}>{subject.name}</Text>
                      </View>
                    ) : (
                      <GlassSurface borderRadius={14}>
                        <View style={styles.chip}>
                          <Text style={[styles.chipLabel, { color: colors.ink }]}>{subject.name}</Text>
                        </View>
                      </GlassSurface>
                    )}
                  </Pressable>
                );
              })}
            </View>
            <Text style={[styles.helperText, { color: colors.inkSoft }]}>{selectedSubjectIds.length} of {MAX_SUBJECTS} subjects selected</Text>

            <Text style={[styles.sectionLabel, { color: colors.inkSoft }]}>NUMBER OF QUESTIONS</Text>
            <GlassSurface borderRadius={20} style={{ marginBottom: 12 }}>
              <View style={styles.questionsCard}>
                <View>
                  <Text style={[styles.questionsCount, { color: colors.ink }]}>{numQuestions}</Text>
                  <Text style={[styles.questionsSub, { color: colors.inkSoft }]}>questions · 1-50 allowed</Text>
                </View>
                <View style={styles.stepperRow}>
                  <Pressable style={[styles.stepperBtn, { backgroundColor: colors.glassFillStrong }]} onPress={() => adjustQuestions(-1)}>
                    <Minus size={16} color={colors.ink} strokeWidth={2.5} />
                  </Pressable>
                  <Pressable style={[styles.stepperBtn, { backgroundColor: colors.glassFillStrong }]} onPress={() => adjustQuestions(1)}>
                    <Plus size={16} color={colors.ink} strokeWidth={2.5} />
                  </Pressable>
                </View>
              </View>
            </GlassSurface>

            <GlassSurface borderRadius={16} style={{ marginBottom: 24 }}>
              <View style={styles.timerNote}>
                <Clock size={15} color={colors.forest1} strokeWidth={2} />
                <Text style={[styles.timerNoteText, { color: colors.ink }]}>{numQuestions} questions = {numQuestions} minutes · timer starts once you begin</Text>
              </View>
            </GlassSurface>

            {!isPremium && (
              <GlassSurface borderRadius={16} style={{ marginBottom: 14 }}>
                <View style={styles.timerNote}>
                  <Lock size={15} color={colors.forest1} strokeWidth={2} />
                  <Text style={[styles.timerNoteText, { color: colors.ink }]}>CBT is a Premium feature. Unlock Premium to practise with timed CBT and the JUPEB exam simulation.</Text>
                </View>
              </GlassSurface>
            )}

            <Pressable style={[styles.startBtn, { backgroundColor: colors.lime, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 }, isPremium && selectedSubjectIds.length === 0 && { opacity: 0.5 }]} disabled={isPremium && (selectedSubjectIds.length === 0 || starting)} onPress={handleStart}>
              {!isPremium && <Lock size={16} color="#173404" strokeWidth={2.4} />}
              <Text style={styles.startBtnLabel}>{isPremium ? 'Start practice CBT' : 'Unlock CBT with Premium'}</Text>
            </Pressable>

            <GlassSurface borderRadius={18} style={{ marginTop: 14 }}>
              <Pressable style={styles.examRow} onPress={() => router.push('/cbt/exam-simulation')}>
                <View style={[styles.examIcon, { backgroundColor: 'rgba(110,154,44,0.32)' }]}>
                  <GraduationCap size={18} color={colors.forest1} strokeWidth={2} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.examTitle, { color: colors.ink }]}>JUPEB Exam Simulation</Text>
                  <Text style={[styles.examSub, { color: colors.inkSoft }]}>Fixed 3 subjects · 50 questions · 40 min</Text>
                </View>
                <ChevronRight size={16} color={colors.inkSoft} strokeWidth={2} opacity={0.4} />
              </Pressable>
            </GlassSurface>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 170 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 },
  h1: { fontSize: 24, fontFamily: 'Manrope_800ExtraBold' },
  historyBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12 },
  historyBtnLabel: { fontSize: 12, fontFamily: 'Manrope_700Bold' },
  sectionLabel: { fontSize: 12, fontFamily: 'Manrope_700Bold', opacity: 0.6, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.4 },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  chip: { paddingHorizontal: 16, paddingVertical: 10 },
  chipLabel: { fontSize: 13, fontFamily: 'Manrope_700Bold', opacity: 0.65 },
  chipActive: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 14 },
  chipActiveLabel: { fontSize: 13, fontFamily: 'Manrope_700Bold', color: '#173404' },
  helperText: { fontSize: 11.5, fontFamily: 'Manrope_600SemiBold', opacity: 0.5, marginBottom: 20 },
  segmented: { flexDirection: 'row', padding: 4 },
  segItem: { flex: 1, alignItems: 'center', paddingVertical: 11, borderRadius: 12 },
  segLabel: { fontSize: 13, fontFamily: 'Manrope_700Bold', opacity: 0.6 },
  segLabelActive: { color: '#173404', opacity: 1 },
  questionsCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 18 },
  questionsCount: { fontSize: 30, fontFamily: 'Manrope_800ExtraBold' },
  questionsSub: { fontSize: 12, fontFamily: 'Manrope_600SemiBold', opacity: 0.6, marginTop: 2 },
  stepperRow: { flexDirection: 'row', gap: 8 },
  stepperBtn: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  timerNote: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14 },
  timerNoteText: { flex: 1, fontSize: 12, fontFamily: 'Manrope_600SemiBold', lineHeight: 17 },
  startBtn: { borderRadius: 18, paddingVertical: 16, alignItems: 'center' },
  startBtnLabel: { fontSize: 14.5, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
  examRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 15 },
  examIcon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  examTitle: { fontSize: 13.5, fontFamily: 'Manrope_800ExtraBold' },
  examSub: { fontSize: 11.5, fontFamily: 'Manrope_600SemiBold', opacity: 0.6, marginTop: 1 },
});

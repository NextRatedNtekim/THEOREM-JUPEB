import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Check, Minus, Plus, Clock, GraduationCap, ChevronRight, History } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassSurface } from '../../components/ui/GlassSurface';
import { useTheme } from '../../store/ThemeContext';
import { getSubjects } from '../../services/content';
import { useCbtSession } from '../../store/CbtSessionContext';
import { useStudentProfile } from '../../store/StudentProfileContext';
import type { Subject } from '../../data/mockSubjects';

const MAX_SUBJECTS = 3;
const MIN_QUESTIONS = 1;
const MAX_QUESTIONS = 50;

export default function CbtSetupScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { startSession } = useCbtSession();
  const { subjectIds: chosenSubjectIds } = useStudentProfile();

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>([]);
  const [topicMode, setTopicMode] = useState<'specific' | 'random'>('random');
  const [numQuestions, setNumQuestions] = useState(40);

  useEffect(() => {
    getSubjects().then((data) => {
      setSubjects(data);
      setSelectedSubjectIds(chosenSubjectIds.length > 0 ? chosenSubjectIds.slice(0, MAX_SUBJECTS) : data.slice(0, 2).map((s) => s.id));
      setLoading(false);
    });
  }, []);

  const toggleSubject = (id: string) => {
    setSelectedSubjectIds((prev) => {
      if (prev.includes(id)) return prev.filter((s) => s !== id);
      if (prev.length >= MAX_SUBJECTS) return prev;
      return [...prev, id];
    });
  };

  const adjustQuestions = (delta: number) => setNumQuestions((n) => Math.min(MAX_QUESTIONS, Math.max(MIN_QUESTIONS, n + delta)));

  const handleStart = async () => {
    if (selectedSubjectIds.length === 0) return;
    const actualCount = await startSession({
      mode: 'practice',
      subjectIds: selectedSubjectIds,
      topicMode,
      requestedQuestionCount: numQuestions,
      timeLimitMinutes: numQuestions,
    });
    if (actualCount === 0) {
      Alert.alert('No sample questions yet', "These subjects don\u2019t have sample questions loaded yet — more are on the way via the CMS.");
      return;
    }
    if (actualCount < numQuestions) {
      Alert.alert(
        'Fewer sample questions available',
        `Only ${actualCount} sample question${actualCount === 1 ? '' : 's'} exist for these subjects right now. Starting with ${actualCount}.`,
        [{ text: 'Start', onPress: () => router.push('/cbt/active') }]
      );
      return;
    }
    router.push('/cbt/active');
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

        {loading ? (
          <ActivityIndicator color={colors.forest1} style={{ marginTop: 40 }} />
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

            <Text style={[styles.sectionLabel, { color: colors.inkSoft }]}>TOPIC MODE</Text>
            <GlassSurface borderRadius={16} style={{ marginBottom: 20 }}>
              <View style={styles.segmented}>
                <Pressable style={[styles.segItem, topicMode === 'specific' && { backgroundColor: colors.lime }]} onPress={() => setTopicMode('specific')}>
                  <Text style={[styles.segLabel, { color: colors.inkSoft }, topicMode === 'specific' && styles.segLabelActive]}>Specific topics</Text>
                </Pressable>
                <Pressable style={[styles.segItem, topicMode === 'random' && { backgroundColor: colors.lime }]} onPress={() => setTopicMode('random')}>
                  <Text style={[styles.segLabel, { color: colors.inkSoft }, topicMode === 'random' && styles.segLabelActive]}>Random topics</Text>
                </Pressable>
              </View>
            </GlassSurface>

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

            <Pressable style={[styles.startBtn, { backgroundColor: colors.lime }, selectedSubjectIds.length === 0 && { opacity: 0.5 }]} disabled={selectedSubjectIds.length === 0} onPress={handleStart}>
              <Text style={styles.startBtnLabel}>Start practice CBT</Text>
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
  content: { paddingHorizontal: 20, paddingBottom: 130 },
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

import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { PlayCircle, ChevronRight } from 'lucide-react-native';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassSurface } from '../../components/ui/GlassSurface';
import { GlassTopBar } from '../../components/ui/GlassTopBar';
import { StaticGlassTabBar } from '../../components/ui/StaticGlassTabBar';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/AsyncState';
import { QuestionCard } from '../../components/content/QuestionCard';
import { useTheme } from '../../store/ThemeContext';
import { useCalculator } from '../../store/CalculatorContext';
import { Calculator } from 'lucide-react-native';
import { useCbtSession } from '../../store/CbtSessionContext';
import { useSubjects } from '../../hooks/useSubjects';
import { useAsync } from '../../hooks/useAsync';
import { ApiError, errorMessage } from '../../lib/api';
import { findSection, getQuestions, type Question } from '../../services/content';

/**
 * Practice for ONE section: THEOREM-written practice questions.
 *  - Objective: pick a topic (or the whole section) to start a Practice CBT.
 *    The CMS serves the questions, grades the attempt and reveals answers
 *    only after submission.
 *  - Theory: read-only — question plus model answer; nothing to submit.
 */
export default function PracticeSectionScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { open: openCalculator } = useCalculator();
  const { sectionId } = useLocalSearchParams<{ sectionId: string }>();
  const { subjects, loading, error, reload } = useSubjects();
  const { startTopicPractice } = useCbtSession();
  const found = findSection(subjects, sectionId);
  const [starting, setStarting] = useState<string | null>(null);
  const [showTheory, setShowTheory] = useState(false);

  const theory = useAsync<Question[]>(
    () => (showTheory ? getQuestions({ sectionId, kind: 'PRACTICE', type: 'THEORY' }) : Promise.resolve([])),
    [sectionId, showTheory]
  );

  const start = async (key: string, topicId?: string) => {
    if (!found) return;
    setStarting(key);
    try {
      const count = await startTopicPractice({ subjectId: found.subject.id, sectionId: found.section.id, topicId });
      if (count === 0) {
        Alert.alert('No questions yet', 'There are no published practice questions here yet.');
        return;
      }
      router.push('/cbt/active');
    } catch (e) {
      if (e instanceof ApiError && e.isPremiumRequired) router.push('/premium/upgrade');
      else if (e instanceof ApiError && e.status === 400 && /no published/i.test(e.message)) {
        Alert.alert('No questions yet', 'There are no published practice questions here yet.');
      } else Alert.alert('Could not start practice', errorMessage(e));
    } finally {
      setStarting(null);
    }
  };

  const mcqTotal = found?.section.counts.practiceMcq ?? 0;
  const theoryTotal = found?.section.counts.practiceTheory ?? 0;

  return (
    <View style={[styles.root, { backgroundColor: colors.offWhite }]}>
      <GlassBackground />
      <GlassTopBar title={found ? `${found.section.code} · Practice` : 'Practice questions'} rightIcon={Calculator} onRightPress={openCalculator} />

      {loading && !found ? (
        <LoadingState />
      ) : error && !found ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !found ? (
        <EmptyState title="Section not found" />
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Text style={[styles.subject, { color: colors.inkSoft }]}>{found.subject.name}</Text>
          <Text style={[styles.title, { color: colors.ink }]}>{found.section.title}</Text>

          <Text style={[styles.label, { color: colors.inkSoft }]}>OBJECTIVE PRACTICE</Text>
          {mcqTotal === 0 ? (
            <EmptyState title="No objective practice questions yet" />
          ) : (
            <View style={{ gap: 10 }}>
              <Pressable style={[styles.allBtn, { backgroundColor: colors.lime }]} onPress={() => start('all')} disabled={starting !== null}>
                {starting === 'all' ? <ActivityIndicator color="#173404" /> : <PlayCircle size={18} color="#173404" strokeWidth={2.4} />}
                <Text style={styles.allBtnLabel}>Practise the whole section · {mcqTotal} questions</Text>
              </Pressable>

              {found.section.topics
                .filter((t) => t.counts.practiceMcq > 0)
                .map((t) => (
                  <GlassSurface key={t.id} borderRadius={18}>
                    <Pressable style={styles.row} onPress={() => start(t.id, t.id)} disabled={starting !== null}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.topic, { color: colors.ink }]}>{t.name}</Text>
                        <Text style={[styles.meta, { color: colors.inkSoft }]}>
                          {t.counts.practiceMcq} question{t.counts.practiceMcq === 1 ? '' : 's'}
                        </Text>
                      </View>
                      {starting === t.id ? <ActivityIndicator size="small" color={colors.forest2} /> : <ChevronRight size={16} color={colors.inkSoft} opacity={0.4} />}
                    </Pressable>
                  </GlassSurface>
                ))}
            </View>
          )}

          {theoryTotal > 0 && (
            <>
              <Text style={[styles.label, { color: colors.inkSoft, marginTop: 24 }]}>THEORY PRACTICE (READ-ONLY)</Text>
              {!showTheory ? (
                <Pressable style={[styles.allBtn, { backgroundColor: colors.lime }]} onPress={() => setShowTheory(true)}>
                  <Text style={styles.allBtnLabel}>Read {theoryTotal} theory question{theoryTotal === 1 ? '' : 's'}</Text>
                </Pressable>
              ) : theory.loading ? (
                <LoadingState />
              ) : theory.error ? (
                <ErrorState message={theory.error} onRetry={theory.reload} />
              ) : (
                <View style={{ gap: 12 }}>
                  {(theory.data ?? []).map((q, i) => (
                    <QuestionCard key={q.id} question={q} index={i} />
                  ))}
                </View>
              )}
            </>
          )}
        </ScrollView>
      )}

      <StaticGlassTabBar active="library" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 130 },
  subject: { fontSize: 12, fontFamily: 'Manrope_700Bold' },
  title: { fontSize: 18, fontFamily: 'Manrope_800ExtraBold', marginTop: 2, marginBottom: 20 },
  label: { fontSize: 11, fontFamily: 'Manrope_800ExtraBold', letterSpacing: 0.8, marginBottom: 10 },
  allBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 16, paddingVertical: 14 },
  allBtnLabel: { color: '#173404', fontSize: 13.5, fontFamily: 'Manrope_800ExtraBold' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 15 },
  topic: { fontSize: 14, fontFamily: 'Manrope_700Bold' },
  meta: { fontSize: 11.5, fontFamily: 'Manrope_600SemiBold', marginTop: 2 },
});

import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, RefreshControl } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassSurface } from '../../components/ui/GlassSurface';
import { GlassTopBar } from '../../components/ui/GlassTopBar';
import { StaticGlassTabBar } from '../../components/ui/StaticGlassTabBar';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/AsyncState';
import { QuestionCard } from '../../components/content/QuestionCard';
import { useTheme } from '../../store/ThemeContext';
import { useCalculator } from '../../store/CalculatorContext';
import { Calculator } from 'lucide-react-native';
import { useSubjects } from '../../hooks/useSubjects';
import { useAsync } from '../../hooks/useAsync';
import { findSection, getQuestions, yearsOf, type Question, type QuestionType } from '../../services/content';

const PAGE = 25;

/**
 * Read Mode for ONE section: authentic past (JUPEB) questions with their
 * answers. MCQs show the correct option and explanation; theory questions
 * show a collapsible model answer. Past questions only — practice
 * questions live under Practice. Filter by year, topic and type.
 */
export default function PastQuestionsSectionScreen() {
  const { colors } = useTheme();
  const { open: openCalculator } = useCalculator();
  const { sectionId } = useLocalSearchParams<{ sectionId: string }>();
  const { subjects } = useSubjects();
  const found = findSection(subjects, sectionId);

  const { data, loading, error, reload } = useAsync<Question[]>(
    () => getQuestions({ sectionId, kind: 'PAST', type: 'all', mode: 'read' }),
    [sectionId]
  );

  const [year, setYear] = useState<number | null>(null);
  const [topicId, setTopicId] = useState<string | null>(null);
  const [type, setType] = useState<QuestionType>('MCQ');
  const [shown, setShown] = useState(PAGE);

  const all = data ?? [];
  const years = useMemo(() => yearsOf(all), [all]);
  const hasMcq = all.some((q) => q.type === 'MCQ');
  const hasTheory = all.some((q) => q.type === 'THEORY');
  const activeType: QuestionType = type === 'MCQ' && !hasMcq && hasTheory ? 'THEORY' : type;

  const filtered = all.filter(
    (q) => q.type === activeType && (year === null || q.year === year) && (topicId === null || q.topicId === topicId)
  );

  const reset = (fn: () => void) => {
    fn();
    setShown(PAGE);
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.offWhite }]}>
      <GlassBackground />
      <GlassTopBar title={found ? `${found.section.code} · Past questions` : 'Past questions'} rightIcon={Calculator} onRightPress={openCalculator} />

      {loading && !data ? (
        <LoadingState label="Loading past questions…" />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : all.length === 0 ? (
        <EmptyState title="No past questions yet" message="Published past questions for this section will appear here." />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={reload} tintColor={colors.forest2} />}
        >
          {hasMcq && hasTheory && (
            <View style={styles.segment}>
              {(['MCQ', 'THEORY'] as const).map((t) => (
                <Chip key={t} label={t === 'MCQ' ? 'Objective' : 'Theory'} active={activeType === t} onPress={() => reset(() => setType(t))} colors={colors} />
              ))}
            </View>
          )}

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chips}>
            <Chip label="All years" active={year === null} onPress={() => reset(() => setYear(null))} colors={colors} />
            {years.map((y) => (
              <Chip key={y.year} label={`${y.year}`} active={year === y.year} onPress={() => reset(() => setYear(y.year))} colors={colors} />
            ))}
          </ScrollView>

          {found && found.section.topics.length > 1 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chips}>
              <Chip label="All topics" active={topicId === null} onPress={() => reset(() => setTopicId(null))} colors={colors} />
              {found.section.topics.map((t) => (
                <Chip key={t.id} label={t.name} active={topicId === t.id} onPress={() => reset(() => setTopicId(t.id))} colors={colors} />
              ))}
            </ScrollView>
          )}

          <Text style={[styles.count, { color: colors.inkSoft }]}>
            {filtered.length} question{filtered.length === 1 ? '' : 's'}
          </Text>

          <View style={{ gap: 12 }}>
            {filtered.slice(0, shown).map((q, i) => (
              <QuestionCard key={q.id} question={q} index={i} />
            ))}
          </View>

          {filtered.length === 0 && <EmptyState title="Nothing matches these filters" />}

          {filtered.length > shown && (
            <Pressable style={[styles.more, { backgroundColor: colors.lime }]} onPress={() => setShown((n) => n + PAGE)}>
              <Text style={styles.moreLabel}>Show more</Text>
            </Pressable>
          )}
        </ScrollView>
      )}

      <StaticGlassTabBar active="library" />
    </View>
  );
}

function Chip({ label, active, onPress, colors }: { label: string; active: boolean; onPress: () => void; colors: ReturnType<typeof useTheme>['colors'] }) {
  return (
    <Pressable onPress={onPress}>
      {active ? (
        <View style={[styles.chipActive, { backgroundColor: colors.lime }]}>
          <Text style={styles.chipActiveLabel}>{label}</Text>
        </View>
      ) : (
        <GlassSurface borderRadius={14} style={{ marginRight: 8 }}>
          <View style={styles.chip}>
            <Text style={[styles.chipLabel, { color: colors.inkSoft }]}>{label}</Text>
          </View>
        </GlassSurface>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 170 },
  segment: { flexDirection: 'row', marginBottom: 12 },
  chips: { marginBottom: 12 },
  chip: { paddingHorizontal: 16, paddingVertical: 9 },
  chipLabel: { fontSize: 12.5, fontFamily: 'Manrope_700Bold', opacity: 0.7 },
  chipActive: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 14, marginRight: 8 },
  chipActiveLabel: { fontSize: 12.5, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
  count: { fontSize: 12, fontFamily: 'Manrope_700Bold', marginBottom: 12 },
  more: { alignSelf: 'center', marginTop: 16, borderRadius: 14, paddingHorizontal: 24, paddingVertical: 12 },
  moreLabel: { color: '#173404', fontSize: 13.5, fontFamily: 'Manrope_800ExtraBold' },
});

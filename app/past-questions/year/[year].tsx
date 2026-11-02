import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, RefreshControl } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Calculator, Lock } from 'lucide-react-native';
import { GlassBackground } from '../../../components/ui/GlassBackground';
import { GlassSurface } from '../../../components/ui/GlassSurface';
import { GlassTopBar } from '../../../components/ui/GlassTopBar';
import { StaticGlassTabBar } from '../../../components/ui/StaticGlassTabBar';
import { EmptyState, ErrorState, LoadingState } from '../../../components/ui/AsyncState';
import { QuestionCard } from '../../../components/content/QuestionCard';
import { useTheme } from '../../../store/ThemeContext';
import { useCalculator } from '../../../store/CalculatorContext';
import { useSubjects } from '../../../hooks/useSubjects';
import { useAsync } from '../../../hooks/useAsync';
import { getQuestions, type Question, type QuestionType } from '../../../services/content';

const PAGE = 25;

/**
 * Read Mode for ONE YEAR of a subject, across every section: the
 * alternative to opening a section (001–004) first. Shows that year's
 * authentic past questions with their answers, grouped by section, with
 * filters for section and Objective/Theory. Sections the student hasn't
 * unlocked are left out by the server; a banner offers the upgrade.
 */
export default function PastQuestionsYearScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { open: openCalculator } = useCalculator();
  const { year: yearParam, subjectId } = useLocalSearchParams<{ year: string; subjectId: string }>();
  const year = Number(yearParam);
  const { subjects } = useSubjects();
  const subject = subjects.find((s) => s.id === subjectId);

  const { data, loading, error, reload } = useAsync<Question[]>(
    () => getQuestions({ subjectId, kind: 'PAST', year, type: 'all', mode: 'read' }),
    [subjectId, year]
  );

  const [sectionId, setSectionId] = useState<string | null>(null);
  const [type, setType] = useState<QuestionType>('MCQ');
  const [shown, setShown] = useState(PAGE);

  const all = data ?? [];
  const hasMcq = all.some((q) => q.type === 'MCQ');
  const hasTheory = all.some((q) => q.type === 'THEORY');
  const activeType: QuestionType = type === 'MCQ' && !hasMcq && hasTheory ? 'THEORY' : type;

  const sectionOf = (id: string | null) => subject?.sections.find((s) => s.id === id);
  // Sections that actually have questions this year, in order (001, 002, …).
  const sectionsWithQuestions = useMemo(() => {
    const ids = new Set(all.map((q) => q.sectionId));
    return (subject?.sections ?? []).filter((s) => ids.has(s.id));
  }, [all, subject]);

  const filtered = all
    .filter((q) => q.type === activeType && (sectionId === null || q.sectionId === sectionId))
    .sort((a, b) => (sectionOf(a.sectionId)?.number ?? '').localeCompare(sectionOf(b.sectionId)?.number ?? ''));

  const lockedSections = (subject?.sections ?? []).filter((s) => s.locked);

  const reset = (fn: () => void) => {
    fn();
    setShown(PAGE);
  };

  // Group the visible slice by section so each block has a heading.
  const visible = filtered.slice(0, shown);
  const groups: { sectionId: string | null; questions: Question[] }[] = [];
  for (const q of visible) {
    const last = groups[groups.length - 1];
    if (last && last.sectionId === q.sectionId) last.questions.push(q);
    else groups.push({ sectionId: q.sectionId, questions: [q] });
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.offWhite }]}>
      <GlassBackground />
      <GlassTopBar title={`${subject?.name ?? 'Past questions'} · ${yearParam}`} rightIcon={Calculator} onRightPress={openCalculator} />

      {loading && !data ? (
        <LoadingState label="Loading past questions…" />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={reload} tintColor={colors.forest2} />}
        >
          {lockedSections.length > 0 && (
            <Pressable style={styles.lockBanner} onPress={() => router.push('/premium/upgrade')}>
              <Lock size={16} color="#854F0B" strokeWidth={2} />
              <Text style={styles.lockText}>
                {lockedSections.map((s) => s.code).join(', ')} {lockedSections.length === 1 ? 'is' : 'are'} Premium — upgrade to see every {yearParam} question.
              </Text>
            </Pressable>
          )}

          {all.length === 0 ? (
            <EmptyState title={`No ${yearParam} questions available`} message="There are no published past questions for this year that you can open." />
          ) : (
            <>
              {hasMcq && hasTheory && (
                <View style={styles.segment}>
                  {(['MCQ', 'THEORY'] as const).map((t) => (
                    <Chip key={t} label={t === 'MCQ' ? 'Objective' : 'Theory'} active={activeType === t} onPress={() => reset(() => setType(t))} colors={colors} />
                  ))}
                </View>
              )}

              {sectionsWithQuestions.length > 1 && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chips}>
                  <Chip label="All sections" active={sectionId === null} onPress={() => reset(() => setSectionId(null))} colors={colors} />
                  {sectionsWithQuestions.map((s) => (
                    <Chip key={s.id} label={s.code} active={sectionId === s.id} onPress={() => reset(() => setSectionId(s.id))} colors={colors} />
                  ))}
                </ScrollView>
              )}

              <Text style={[styles.count, { color: colors.inkSoft }]}>
                {filtered.length} question{filtered.length === 1 ? '' : 's'}
              </Text>

              {groups.map((g, gi) => {
                const sec = sectionOf(g.sectionId);
                const before = groups.slice(0, gi).reduce((n, x) => n + x.questions.length, 0);
                return (
                  <View key={`${g.sectionId}-${gi}`} style={{ gap: 12, marginBottom: 18 }}>
                    {sec && (
                      <Text style={[styles.groupTitle, { color: colors.forest1 }]}>
                        {sec.code} — {sec.title}
                      </Text>
                    )}
                    {g.questions.map((q, i) => (
                      <QuestionCard key={q.id} question={q} index={before + i} />
                    ))}
                  </View>
                );
              })}

              {filtered.length === 0 && <EmptyState title="Nothing matches these filters" />}

              {filtered.length > shown && (
                <Pressable style={[styles.more, { backgroundColor: colors.lime }]} onPress={() => setShown((n) => n + PAGE)}>
                  <Text style={styles.moreLabel}>Show more</Text>
                </Pressable>
              )}
            </>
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
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 170 },
  segment: { flexDirection: 'row', marginBottom: 12 },
  chips: { marginBottom: 12 },
  chipActive: { borderRadius: 14, paddingHorizontal: 14, paddingVertical: 8, marginRight: 8 },
  chipActiveLabel: { fontSize: 12.5, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
  chip: { paddingHorizontal: 14, paddingVertical: 8 },
  chipLabel: { fontSize: 12.5, fontFamily: 'Manrope_700Bold' },
  count: { fontSize: 12, fontFamily: 'Manrope_700Bold', marginBottom: 12, opacity: 0.8 },
  groupTitle: { fontSize: 13, fontFamily: 'Manrope_800ExtraBold', letterSpacing: 0.2, marginTop: 4 },
  lockBanner: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(250,199,117,0.3)', borderRadius: 14, padding: 12, marginBottom: 14 },
  lockText: { flex: 1, fontSize: 12.5, fontFamily: 'Manrope_700Bold', color: '#854F0B', lineHeight: 17 },
  more: { borderRadius: 14, paddingVertical: 13, alignItems: 'center', marginTop: 4 },
  moreLabel: { fontSize: 13.5, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
});

import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { Folder, ChevronRight, Lock, CalendarDays } from 'lucide-react-native';
import { GlassBackground } from '../ui/GlassBackground';
import { GlassSurface } from '../ui/GlassSurface';
import { GlassTopBar } from '../ui/GlassTopBar';
import { StaticGlassTabBar } from '../ui/StaticGlassTabBar';
import { EmptyState, ErrorState, LoadingState } from '../ui/AsyncState';
import { useTheme } from '../../store/ThemeContext';
import { useStudentProfile } from '../../store/StudentProfileContext';
import { useSubjects } from '../../hooks/useSubjects';
import { getPastYears, resolveSubjects, type Section, type Subject } from '../../services/content';
import { useAsync } from '../../hooks/useAsync';

/**
 * Shared "pick a subject, then one of its sections" screen used by Study
 * Notes, Past Questions and Practice Questions. It renders the live
 * Subject → Section hierarchy from the CMS:
 *
 *   [Subject chips]  →  CHE 001 — General Chemistry I   ›
 *                       CHE 002 — General Chemistry II  🔒
 *
 * A locked (premium) section shows a lock and sends a free student to the
 * upgrade screen instead of the content.
 */
export function ContentBrowser({
  title,
  sectionPath,
  countLabel,
  yearPath,
}: {
  title: string;
  /** Route prefix; the section id is appended, e.g. "/study-notes". */
  sectionPath: string;
  /** Right-hand caption for a section, e.g. "3 notes". */
  countLabel: (section: Section) => string;
  /**
   * Past Questions only: route prefix for "Browse by year". When given, a
   * "By section | By year" switch appears under the subject chips, and a
   * year opens `${yearPath}/${year}?subjectId=…`.
   */
  yearPath?: string;
}) {
  const router = useRouter();
  const { colors } = useTheme();
  const { subjectIds } = useStudentProfile();
  const { subjects, loading, error, reload } = useSubjects();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [mode, setMode] = useState<'sections' | 'years'>('sections');

  // Start on the student's own first subject, else the first available.
  useEffect(() => {
    if (activeId || subjects.length === 0) return;
    const mine = resolveSubjects(subjectIds, subjects)[0];
    setActiveId((mine ?? subjects[0]).id);
  }, [subjects, subjectIds, activeId]);

  const active: Subject | undefined = subjects.find((s) => s.id === activeId);

  // Years with past questions for the chosen subject (only fetched in "By year" mode).
  const years = useAsync(() => getPastYears(active!.id), [active?.id, mode], Boolean(yearPath) && mode === 'years' && Boolean(active));

  const open = (section: Section) => {
    if (section.locked) {
      router.push('/premium/upgrade');
      return;
    }
    router.push(`${sectionPath}/${section.id}` as never);
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.offWhite }]}>
      <GlassBackground />
      <GlassTopBar title={title} />

      {loading && subjects.length === 0 ? (
        <LoadingState />
      ) : error && subjects.length === 0 ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !active ? (
        <EmptyState title="No subjects yet" message="Subjects will appear here once they are added." />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={reload} tintColor={colors.forest2} />}
        >
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.subjectScroll}>
            {subjects.map((subject) => {
              const isActive = subject.id === activeId;
              return (
                <Pressable key={subject.id} onPress={() => setActiveId(subject.id)}>
                  {isActive ? (
                    <View style={[styles.chipActive, { backgroundColor: colors.lime }]}>
                      <Text style={styles.chipActiveLabel}>{subject.name}</Text>
                    </View>
                  ) : (
                    <GlassSurface borderRadius={16} style={{ marginRight: 10 }}>
                      <View style={styles.chip}>
                        <Text style={[styles.chipLabel, { color: colors.inkSoft }]}>{subject.name}</Text>
                      </View>
                    </GlassSurface>
                  )}
                </Pressable>
              );
            })}
          </ScrollView>

          {yearPath && (
            <View style={styles.modeRow}>
              {(['sections', 'years'] as const).map((m) => (
                <Pressable key={m} onPress={() => setMode(m)} accessibilityRole="button" accessibilityState={{ selected: mode === m }}>
                  {mode === m ? (
                    <View style={[styles.modeActive, { backgroundColor: colors.forest1 }]}>
                      <Text style={styles.modeActiveLabel}>{m === 'sections' ? 'By section' : 'By year'}</Text>
                    </View>
                  ) : (
                    <GlassSurface borderRadius={14} style={{ marginRight: 8 }}>
                      <View style={styles.modeIdle}>
                        <Text style={[styles.modeIdleLabel, { color: colors.inkSoft }]}>{m === 'sections' ? 'By section' : 'By year'}</Text>
                      </View>
                    </GlassSurface>
                  )}
                </Pressable>
              ))}
            </View>
          )}

          {yearPath && mode === 'years' ? (
            <View style={styles.list}>
              {years.loading ? (
                <LoadingState />
              ) : years.error ? (
                <ErrorState message={years.error} onRetry={years.reload} />
              ) : (years.data ?? []).length === 0 ? (
                <EmptyState title={`No past questions for ${active.name} yet`} message="Years will appear here once past questions are published." />
              ) : (
                (years.data ?? []).map((y) => {
                  const lockedOnly = y.count === 0 && y.lockedCount > 0;
                  return (
                    <GlassSurface key={y.year} borderRadius={18}>
                      <Pressable
                        style={styles.row}
                        accessibilityLabel={`${y.year}, ${y.count} questions`}
                        onPress={() =>
                          lockedOnly ? router.push('/premium/upgrade') : router.push(`${yearPath}/${y.year}?subjectId=${active.id}` as never)
                        }
                      >
                        <View style={styles.icon}>
                          {lockedOnly ? <Lock size={18} color="#173404" strokeWidth={2} /> : <CalendarDays size={18} color="#173404" strokeWidth={2} />}
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.name, { color: colors.ink }]}>{y.year}</Text>
                          {y.lockedCount > 0 && !lockedOnly && (
                            <Text style={[styles.code, { color: colors.inkSoft }]}>+ {y.lockedCount} more in Premium sections</Text>
                          )}
                        </View>
                        <Text style={[styles.count, { color: colors.inkSoft }]}>
                          {lockedOnly ? 'Premium' : `${y.count} question${y.count === 1 ? '' : 's'}`}
                        </Text>
                        <ChevronRight size={16} color={colors.inkSoft} strokeWidth={2} opacity={0.4} />
                      </Pressable>
                    </GlassSurface>
                  );
                })
              )}
            </View>
          ) : (
          <View style={styles.list}>
            {active.sections.length === 0 ? (
              <EmptyState title={`No sections for ${active.name} yet`} />
            ) : (
              active.sections.map((section) => (
                <GlassSurface key={section.id} borderRadius={18}>
                  <Pressable style={styles.row} onPress={() => open(section)} accessibilityLabel={`${section.code}, ${section.title}`}>
                    <View style={styles.icon}>
                      {section.locked ? <Lock size={18} color="#173404" strokeWidth={2} /> : <Folder size={18} color="#173404" strokeWidth={2} />}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.code, { color: colors.inkSoft }]}>{section.code}</Text>
                      <Text style={[styles.name, { color: colors.ink }]} numberOfLines={2}>
                        {section.title}
                      </Text>
                    </View>
                    <Text style={[styles.count, { color: colors.inkSoft }]}>{section.locked ? 'Premium' : countLabel(section)}</Text>
                    <ChevronRight size={16} color={colors.inkSoft} strokeWidth={2} opacity={0.4} />
                  </Pressable>
                </GlassSurface>
              ))
            )}
          </View>
          )}
        </ScrollView>
      )}

      <StaticGlassTabBar active="library" />
    </View>
  );
}

const styles = StyleSheet.create({
  modeRow: { flexDirection: 'row', marginBottom: 14 },
  modeActive: { borderRadius: 14, paddingHorizontal: 16, paddingVertical: 9, marginRight: 8 },
  modeActiveLabel: { fontSize: 13, fontFamily: 'Manrope_800ExtraBold', color: '#FFFFFF' },
  modeIdle: { paddingHorizontal: 16, paddingVertical: 9 },
  modeIdleLabel: { fontSize: 13, fontFamily: 'Manrope_700Bold' },
  root: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 130 },
  subjectScroll: { marginBottom: 18 },
  chip: { paddingHorizontal: 20, paddingVertical: 11 },
  chipLabel: { fontSize: 13, fontFamily: 'Manrope_700Bold', opacity: 0.65 },
  chipActive: { paddingHorizontal: 20, paddingVertical: 11, borderRadius: 16, marginRight: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)' },
  chipActiveLabel: { fontSize: 13, fontFamily: 'Manrope_700Bold', color: '#173404' },
  list: { gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 15 },
  icon: { width: 40, height: 40, borderRadius: 13, backgroundColor: 'rgba(110,154,44,0.32)', alignItems: 'center', justifyContent: 'center' },
  code: { fontSize: 11, fontFamily: 'Manrope_800ExtraBold', letterSpacing: 0.4 },
  name: { fontSize: 14, fontFamily: 'Manrope_700Bold', marginTop: 1 },
  count: { fontSize: 11.5, fontFamily: 'Manrope_700Bold' },
});

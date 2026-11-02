import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { FileText, Lock } from 'lucide-react-native';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassSurface } from '../../components/ui/GlassSurface';
import { GlassTopBar } from '../../components/ui/GlassTopBar';
import { StaticGlassTabBar } from '../../components/ui/StaticGlassTabBar';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/AsyncState';
import { useTheme } from '../../store/ThemeContext';
import { useStudentProfile } from '../../store/StudentProfileContext';
import { useSubjects } from '../../hooks/useSubjects';
import { resolveSubjects } from '../../services/content';

/**
 * Course outline — the REAL approved outline, as the CMS holds it:
 * Subject → Section (CHE 001 — General Chemistry I) → Topics.
 *
 * (It used to show a fixed "Full course outline (PDF)" row and a topic
 * list from bundled sample data; the PDF buttons did nothing. The outline
 * is now exactly the sections and topics admins maintain in the CMS.)
 */
export default function CourseOutlineScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { subjectIds } = useStudentProfile();
  const { subjects, loading, error, reload } = useSubjects();
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    if (activeId || subjects.length === 0) return;
    const mine = resolveSubjects(subjectIds, subjects)[0];
    setActiveId((mine ?? subjects[0]).id);
  }, [subjects, subjectIds, activeId]);

  const active = subjects.find((s) => s.id === activeId);

  return (
    <View style={[styles.root, { backgroundColor: colors.offWhite }]}>
      <GlassBackground />
      <GlassTopBar title="Course outline" />

      {loading && subjects.length === 0 ? (
        <LoadingState />
      ) : error && subjects.length === 0 ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !active ? (
        <EmptyState title="No subjects yet" message="The course outline will appear once subjects are added." />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={reload} tintColor={colors.forest1} />}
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

          <GlassSurface borderRadius={18} gradientColors={['rgba(159,203,46,0.45)', 'rgba(62,90,23,0.3)']} style={{ marginBottom: 14 }}>
            <View style={styles.heroRow}>
              <View style={styles.heroIcon}>
                <FileText size={18} color="#173404" strokeWidth={2} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.heroTitle}>{active.name} course outline</Text>
                <Text style={styles.heroSub}>
                  {active.sections.length} section{active.sections.length === 1 ? '' : 's'} · {active.topics.length} topic{active.topics.length === 1 ? '' : 's'}
                </Text>
              </View>
            </View>
          </GlassSurface>

          {active.sections.length === 0 ? (
            <EmptyState title="No sections yet" message="This subject's outline hasn't been published." />
          ) : (
            <View style={{ gap: 12 }}>
              {active.sections.map((section) => (
                <GlassSurface key={section.id} borderRadius={18}>
                  <View style={styles.sectionBox}>
                    <Pressable style={styles.sectionHeader} onPress={() => section.locked && router.push('/premium/upgrade')} disabled={!section.locked}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.sectionCode, { color: colors.forest1 }]}>{section.code}</Text>
                        <Text style={[styles.sectionTitle, { color: colors.ink }]}>{section.title}</Text>
                      </View>
                      {section.locked && <Lock size={15} color={colors.inkSoft} strokeWidth={2} />}
                    </Pressable>
                    {section.topics.length === 0 ? (
                      <Text style={[styles.topicEmpty, { color: colors.inkSoft }]}>No topics added yet.</Text>
                    ) : (
                      section.topics.map((topic, i) => (
                        <View key={topic.id} style={styles.topicRow}>
                          <Text style={[styles.topicIndex, { color: colors.inkSoft }]}>{i + 1}</Text>
                          <Text style={[styles.topicName, { color: colors.ink }]}>{topic.name}</Text>
                        </View>
                      ))
                    )}
                  </View>
                </GlassSurface>
              ))}
            </View>
          )}
        </ScrollView>
      )}

      <StaticGlassTabBar active="library" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 170 },
  subjectScroll: { marginBottom: 16 },
  chipActive: { borderRadius: 16, paddingHorizontal: 16, paddingVertical: 10, marginRight: 10 },
  chipActiveLabel: { fontSize: 13, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
  chip: { paddingHorizontal: 16, paddingVertical: 10 },
  chipLabel: { fontSize: 13, fontFamily: 'Manrope_700Bold' },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  heroIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: 'rgba(255,255,255,0.5)', alignItems: 'center', justifyContent: 'center' },
  heroTitle: { fontSize: 15, fontFamily: 'Manrope_800ExtraBold', color: '#0e1b03' },
  heroSub: { fontSize: 12, fontFamily: 'Manrope_600SemiBold', color: '#173404', opacity: 0.75, marginTop: 2 },
  sectionBox: { padding: 16, gap: 8 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 4 },
  sectionCode: { fontSize: 11.5, fontFamily: 'Manrope_800ExtraBold', letterSpacing: 0.4 },
  sectionTitle: { fontSize: 15, fontFamily: 'Manrope_800ExtraBold', marginTop: 1 },
  topicRow: { flexDirection: 'row', gap: 10, paddingVertical: 3 },
  topicIndex: { width: 20, fontSize: 12.5, fontFamily: 'Manrope_700Bold', opacity: 0.6 },
  topicName: { flex: 1, fontSize: 13.5, fontFamily: 'Manrope_600SemiBold', lineHeight: 19 },
  topicEmpty: { fontSize: 12.5, fontFamily: 'Manrope_600SemiBold', opacity: 0.6 },
});

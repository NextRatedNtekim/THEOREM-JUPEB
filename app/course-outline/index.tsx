import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { Search, FileText, Download, Library } from 'lucide-react-native';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassSurface } from '../../components/ui/GlassSurface';
import { GlassTopBar } from '../../components/ui/GlassTopBar';
import { StaticGlassTabBar } from '../../components/ui/StaticGlassTabBar';
import { GlassColors } from '../../constants/glass-colors';
import { getSubjects } from '../../services/content';
import { useStudentProfile } from '../../store/StudentProfileContext';
import type { Subject } from '../../data/mockSubjects';

/**
 * Matches 08_Course Outline.
 *
 * Amended per your instruction: Topic Breakdown, Practical Outline,
 * and Exam Format & Weighting rows removed — that content lives inside
 * the outline document itself. Only "Full course outline (PDF)" and
 * "Recommended texts" remain.
 */
export default function CourseOutlineScreen() {
  const { subjectIds: chosenSubjectIds } = useStudentProfile();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeSubjectId, setActiveSubjectId] = useState<string | null>(null);

  useEffect(() => {
    getSubjects().then((data) => {
      setSubjects(data);
      setActiveSubjectId(chosenSubjectIds[0] ?? data[0]?.id ?? null);
      setLoading(false);
    });
  }, []);

  const activeSubject = subjects.find((s) => s.id === activeSubjectId);

  return (
    <View style={styles.root}>
      <GlassBackground />
      <GlassTopBar title="Course outline" rightIcon={Search} onRightPress={() => {}} />

      {loading || !activeSubject ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator color={GlassColors.forest1} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.subjectScroll}>
            {subjects.map((subject) => {
              const active = subject.id === activeSubjectId;
              return (
                <Pressable key={subject.id} onPress={() => setActiveSubjectId(subject.id)}>
                  {active ? (
                    <View style={styles.subjectChipActive}>
                      <Text style={styles.subjectChipActiveLabel}>{subject.name}</Text>
                    </View>
                  ) : (
                    <GlassSurface borderRadius={16} style={{ marginRight: 10 }}>
                      <View style={styles.subjectChip}>
                        <Text style={styles.subjectChipLabel}>{subject.name}</Text>
                      </View>
                    </GlassSurface>
                  )}
                </Pressable>
              );
            })}
          </ScrollView>

          <GlassSurface
            borderRadius={18}
            gradientColors={['rgba(159,203,46,0.45)', 'rgba(62,90,23,0.3)']}
            style={{ marginBottom: 10 }}
          >
            <View style={styles.heroRow}>
              <View style={styles.heroIcon}>
                <FileText size={18} color="#173404" strokeWidth={2} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.heroTitle}>{activeSubject.name} course outline</Text>
                <Text style={styles.heroSub}>Complete syllabus & topic breakdown</Text>
              </View>
            </View>
          </GlassSurface>

          <View style={{ gap: 10 }}>
            <GlassSurface borderRadius={18}>
              <Pressable style={styles.row} onPress={() => {}}>
                <View style={[styles.rowIcon, { backgroundColor: 'rgba(226,75,74,0.2)' }]}>
                  <Download size={18} color="#a32d2d" strokeWidth={2} />
                </View>
                <Text style={styles.rowLabel}>Full course outline (PDF)</Text>
              </Pressable>
            </GlassSurface>
            <GlassSurface borderRadius={18}>
              <Pressable style={styles.row} onPress={() => {}}>
                <View style={[styles.rowIcon, { backgroundColor: 'rgba(127,119,221,0.22)' }]}>
                  <Library size={18} color="#534ab7" strokeWidth={2} />
                </View>
                <Text style={styles.rowLabel}>Recommended texts</Text>
              </Pressable>
            </GlassSurface>
          </View>
        </ScrollView>
      )}

      <StaticGlassTabBar active="library" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: GlassColors.offWhite },
  loadingBox: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 130 },

  subjectScroll: { marginBottom: 18 },
  subjectChip: { paddingHorizontal: 20, paddingVertical: 11 },
  subjectChipLabel: { fontSize: 13, fontFamily: 'Manrope_700Bold', color: GlassColors.inkSoft, opacity: 0.65 },
  subjectChipActive: {
    paddingHorizontal: 20, paddingVertical: 11, borderRadius: 16, marginRight: 10,
    backgroundColor: GlassColors.lime, borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)',
  },
  subjectChipActiveLabel: { fontSize: 13, fontFamily: 'Manrope_700Bold', color: '#173404' },

  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  heroIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: 'rgba(255,255,255,0.5)', alignItems: 'center', justifyContent: 'center' },
  heroTitle: { fontSize: 14.5, fontFamily: 'Manrope_800ExtraBold', color: GlassColors.ink },
  heroSub: { fontSize: 12, fontFamily: 'Manrope_600SemiBold', color: GlassColors.inkSoft, opacity: 0.7, marginTop: 1 },

  row: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 15 },
  rowIcon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  rowLabel: { fontSize: 14, fontFamily: 'Manrope_700Bold', color: GlassColors.ink },
});

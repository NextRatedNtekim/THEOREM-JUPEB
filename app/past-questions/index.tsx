import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronDown, Check, FileText } from 'lucide-react-native';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassSurface } from '../../components/ui/GlassSurface';
import { GlassTopBar } from '../../components/ui/GlassTopBar';
import { StaticGlassTabBar } from '../../components/ui/StaticGlassTabBar';
import { useTheme } from '../../store/ThemeContext';
import { getSubjects, getPastQuestionYears } from '../../services/content';
import { useStudentProfile } from '../../store/StudentProfileContext';
import type { Subject } from '../../data/mockSubjects';
import type { PastQuestionYear } from '../../data/mockPastQuestions';
import { Modal } from 'react-native';

/**
 * Matches 23 Past Questions — Years.
 *
 * Only Biology has real sample years/content loaded (matches the
 * "few real, rest via CMS" pattern used everywhere else) — other
 * subjects show an honest empty state.
 */
export default function PastQuestionsYearsScreen() {
  const router = useRouter();
  const { colors, scheme } = useTheme();
  const { subjectIds: chosenSubjectIds } = useStudentProfile();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [subjectId, setSubjectId] = useState<string | null>(null);
  const [years, setYears] = useState<PastQuestionYear[]>([]);
  const [loading, setLoading] = useState(true);
  const [switcherOpen, setSwitcherOpen] = useState(false);

  useEffect(() => {
    getSubjects().then((data) => {
      setSubjects(data);
      setSubjectId(chosenSubjectIds[0] ?? data[0]?.id ?? null);
    });
  }, []);

  useEffect(() => {
    if (!subjectId) return;
    setLoading(true);
    getPastQuestionYears(subjectId).then((data) => {
      setYears(data);
      setLoading(false);
    });
  }, [subjectId]);

  const subject = subjects.find((s) => s.id === subjectId);

  return (
    <View style={[styles.root, { backgroundColor: colors.offWhite }]}>
      <GlassBackground />
      <GlassTopBar title="Past questions" />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {subject && (
          <GlassSurface borderRadius={20} gradientColors={['rgba(159,203,46,0.5)', 'rgba(62,90,23,0.4)']} style={{ marginBottom: 18 }}>
            <Pressable style={styles.subjectPill} onPress={() => setSwitcherOpen(true)}>
              <Text style={styles.subjectPillLabel}>{subject.name}</Text>
              <ChevronDown size={16} color="#173404" strokeWidth={2} opacity={0.7} />
            </Pressable>
          </GlassSurface>
        )}

        {loading ? (
          <ActivityIndicator color={colors.forest1} style={{ marginTop: 30 }} />
        ) : years.length === 0 ? (
          <Text style={[styles.emptyText, { color: colors.inkSoft }]}>No past questions loaded yet for {subject?.name} — more years are on the way via the CMS.</Text>
        ) : (
          <View style={styles.yearGrid}>
            {years.map((y) => (
              <Pressable key={y.year} style={styles.yearTileWrap} onPress={() => router.push(`/past-questions/${subjectId}/${y.year}`)}>
                <GlassSurface borderRadius={18} style={styles.yearTile}>
                  <FileText size={20} color={colors.forest1} strokeWidth={2} />
                  <Text style={[styles.yearLabel, { color: colors.ink }]}>{y.year}</Text>
                  <Text style={[styles.yearSolved, { color: colors.inkSoft }]}>{y.solvedCount} questions</Text>
                </GlassSurface>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>

      <StaticGlassTabBar active="library" />

      <Modal visible={switcherOpen} transparent animationType="fade" onRequestClose={() => setSwitcherOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setSwitcherOpen(false)}>
          <View style={[styles.modalSheet, { backgroundColor: scheme === 'dark' ? '#1F231A' : '#fff' }]}>
            <Text style={[styles.modalTitle, { color: colors.ink }]}>Choose subject</Text>
            {subjects.map((s) => (
              <Pressable key={s.id} style={styles.modalRow} onPress={() => { setSubjectId(s.id); setSwitcherOpen(false); }}>
                <Text style={[styles.modalRowLabel, { color: colors.ink }]}>{s.name}</Text>
                {s.id === subjectId && <Check size={16} color={colors.forest1} strokeWidth={2.5} />}
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 130 },
  subjectPill: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  subjectPillLabel: { fontSize: 14.5, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
  emptyText: { fontSize: 13, fontFamily: 'Manrope_600SemiBold', opacity: 0.6, textAlign: 'center', paddingVertical: 30, lineHeight: 19 },
  yearGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  yearTileWrap: { width: '31%' },
  yearTile: { alignItems: 'center', paddingVertical: 18, gap: 6 },
  yearLabel: { fontSize: 15, fontFamily: 'Manrope_800ExtraBold' },
  yearSolved: { fontSize: 10, fontFamily: 'Manrope_600SemiBold', opacity: 0.6 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(18,20,15,0.4)', justifyContent: 'flex-end' },
  modalSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 40 },
  modalTitle: { fontSize: 15, fontFamily: 'Manrope_800ExtraBold', marginBottom: 12 },
  modalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14 },
  modalRowLabel: { fontSize: 14, fontFamily: 'Manrope_700Bold' },
});

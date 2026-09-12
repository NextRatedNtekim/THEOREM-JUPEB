import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { Check, ChevronLeft } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassColors } from '../../constants/glass-colors';
import { useStudentProfile, COMBINATION_SUBJECT_COUNT } from '../../store/StudentProfileContext';
import { getSubjectsByTrack } from '../../services/content';
import type { Subject } from '../../data/mockSubjects';

export default function SubjectCombinationScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { track, subjectIds, setSubjectIds } = useStudentProfile();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<string[]>(subjectIds);

  useEffect(() => {
    if (!track) {
      router.replace('/combination/track');
      return;
    }
    getSubjectsByTrack(track).then((data) => {
      setSubjects(data);
      setLoading(false);
    });
  }, [track]);

  const [finishing, setFinishing] = useState(false);
  const [finishError, setFinishError] = useState<string | null>(null);

  const toggle = (id: string) => {
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((s) => s !== id);
      if (prev.length >= COMBINATION_SUBJECT_COUNT) return prev;
      return [...prev, id];
    });
  };

  const handleFinish = async () => {
    if (selected.length !== COMBINATION_SUBJECT_COUNT || finishing) return;
    setFinishing(true);
    setFinishError(null);
    try {
      await setSubjectIds(selected);
      router.replace('/(tabs)');
    } catch {
      setFinishError('Could not save your subjects. Please try again.');
    } finally {
      setFinishing(false);
    }
  };

  return (
    <View style={styles.root}>
      <GlassBackground variant="brand" />
      <View style={[styles.topbar, { paddingTop: insets.top + 14 }]}>
        <Pressable style={styles.backBtn} onPress={() => (router.canGoBack() ? router.back() : router.replace('/combination/university'))}>
          <ChevronLeft size={18} color={GlassColors.ink} strokeWidth={2} />
        </Pressable>
        <Text style={styles.topbarTitle}>Choose {COMBINATION_SUBJECT_COUNT} subjects</Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <ActivityIndicator color={GlassColors.forest1} style={{ marginTop: 40 }} />
      ) : (
        <>
          <Text style={styles.helper}>{selected.length} of {COMBINATION_SUBJECT_COUNT} selected</Text>
          <ScrollView contentContainerStyle={styles.list}>
            {subjects.map((subject) => {
              const isSelected = selected.includes(subject.id);
              return (
                <Pressable key={subject.id} style={[styles.row, isSelected && styles.rowSelected]} onPress={() => toggle(subject.id)}>
                  <View style={styles.codeBadge}>
                    <Text style={styles.codeBadgeLabel}>{subject.code}</Text>
                  </View>
                  <Text style={styles.rowLabel}>{subject.name}</Text>
                  {isSelected && <Check size={16} color={GlassColors.forest1} strokeWidth={2.5} />}
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
            {finishError ? <Text style={styles.errorText}>{finishError}</Text> : null}
            <Pressable
              style={[styles.ctaBtn, (selected.length !== COMBINATION_SUBJECT_COUNT || finishing) && { opacity: 0.5 }]}
              disabled={selected.length !== COMBINATION_SUBJECT_COUNT || finishing}
              onPress={handleFinish}
            >
              {finishing ? <ActivityIndicator color="#173404" /> : <Text style={styles.ctaLabel}>Finish setup</Text>}
            </Pressable>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: GlassColors.offWhite },
  topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 10 },
  backBtn: { width: 40, height: 40, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.6)', alignItems: 'center', justifyContent: 'center' },
  topbarTitle: { fontSize: 16, fontFamily: 'Manrope_800ExtraBold', color: GlassColors.ink },
  helper: { fontSize: 12, fontFamily: 'Manrope_600SemiBold', color: GlassColors.inkSoft, opacity: 0.6, paddingHorizontal: 20, marginBottom: 8 },
  list: { paddingHorizontal: 20, gap: 10, paddingBottom: 100 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(255,255,255,0.6)', borderRadius: 16, padding: 15 },
  rowSelected: { backgroundColor: GlassColors.lime },
  codeBadge: { width: 40, height: 30, borderRadius: 9, backgroundColor: 'rgba(255,255,255,0.6)', alignItems: 'center', justifyContent: 'center' },
  codeBadgeLabel: { fontSize: 10.5, fontFamily: 'Manrope_800ExtraBold', color: GlassColors.ink },
  rowLabel: { flex: 1, fontSize: 14, fontFamily: 'Manrope_700Bold', color: GlassColors.ink },
  footer: { paddingHorizontal: 20, paddingTop: 10 },
  ctaBtn: { backgroundColor: GlassColors.lime, borderRadius: 18, paddingVertical: 16, alignItems: 'center' },
  ctaLabel: { fontSize: 14.5, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
  errorText: { fontSize: 12, fontFamily: 'Manrope_600SemiBold', color: '#E5484D', marginBottom: 8, textAlign: 'center' },
});

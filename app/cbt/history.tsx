import React, { useState } from 'react';
import { View, Text, FlatList, Pressable, StyleSheet } from 'react-native';
import { ChevronLeft, Trophy, Target, ClipboardList } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassSurface } from '../../components/ui/GlassSurface';
import { GlassColors } from '../../constants/glass-colors';
import { useCbtHistory } from '../../store/CbtHistoryContext';

/**
 * Matches Screen 26. Real data from CbtHistoryContext — starts empty
 * for a fresh install; complete a Practice CBT or Exam Simulation to
 * see entries appear here.
 */
export default function CbtHistoryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { entries } = useCbtHistory();
  const [segment, setSegment] = useState<'practice' | 'exam'>('practice');

  const filtered = entries.filter((e) => e.mode === segment);
  const attempts = filtered.length;
  const avgScore = attempts > 0 ? Math.round(filtered.reduce((sum, e) => sum + e.scorePercent, 0) / attempts) : 0;
  const bestScore = attempts > 0 ? Math.max(...filtered.map((e) => e.scorePercent)) : 0;

  return (
    <View style={styles.root}>
      <GlassBackground />
      <View style={[styles.topbar, { paddingTop: insets.top + 14 }]}>
        <Pressable style={styles.backBtn} onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/cbt'))}>
          <ChevronLeft size={18} color={GlassColors.ink} strokeWidth={2} />
        </Pressable>
        <Text style={styles.topbarTitle}>CBT History</Text>
        <View style={{ width: 40 }} />
      </View>

      <GlassSurface borderRadius={16} style={{ marginHorizontal: 20, marginBottom: 14 }}>
        <View style={styles.segmented}>
          <Pressable style={[styles.segItem, segment === 'practice' && styles.segItemActive]} onPress={() => setSegment('practice')}>
            <Text style={[styles.segLabel, segment === 'practice' && styles.segLabelActive]}>Practice CBT</Text>
          </Pressable>
          <Pressable style={[styles.segItem, segment === 'exam' && styles.segItemActive]} onPress={() => setSegment('exam')}>
            <Text style={[styles.segLabel, segment === 'exam' && styles.segLabelActive]}>Exam Simulation</Text>
          </Pressable>
        </View>
      </GlassSurface>

      <View style={styles.statsRow}>
        <StatChip icon={ClipboardList} value={attempts} label="Attempts" />
        <StatChip icon={Target} value={`${avgScore}%`} label="Avg score" />
        <StatChip icon={Trophy} value={`${bestScore}%`} label="Best score" />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(e) => e.id}
        contentContainerStyle={styles.content}
        ListEmptyComponent={
          <Text style={styles.emptyText}>
            No {segment === 'practice' ? 'Practice CBT' : 'Exam Simulation'} attempts yet — complete one from the CBT tab to see it here.
          </Text>
        }
        renderItem={({ item }) => (
          <GlassSurface borderRadius={16} style={{ marginBottom: 10 }}>
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowSubjects}>{item.subjectNames.join(', ')}</Text>
                <Text style={styles.rowMeta}>
                  {item.questionCount} questions · {new Date(item.completedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                </Text>
              </View>
              <Text style={styles.rowScore}>{item.scorePercent}%</Text>
            </View>
          </GlassSurface>
        )}
      />
    </View>
  );
}

function StatChip({ icon: Icon, value, label }: { icon: any; value: string | number; label: string }) {
  return (
    <GlassSurface borderRadius={16} style={styles.statChip}>
      <Icon size={16} color={GlassColors.forest1} strokeWidth={2} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: GlassColors.offWhite },
  topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 10 },
  backBtn: { width: 40, height: 40, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.6)', alignItems: 'center', justifyContent: 'center' },
  topbarTitle: { fontSize: 17, fontFamily: 'Manrope_800ExtraBold', color: GlassColors.ink },
  segmented: { flexDirection: 'row', padding: 4 },
  segItem: { flex: 1, alignItems: 'center', paddingVertical: 11, borderRadius: 12 },
  segItemActive: { backgroundColor: GlassColors.lime },
  segLabel: { fontSize: 12.5, fontFamily: 'Manrope_700Bold', color: GlassColors.inkSoft, opacity: 0.6 },
  segLabelActive: { color: '#173404', opacity: 1 },
  statsRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 20, marginBottom: 16 },
  statChip: { flex: 1, alignItems: 'center', paddingVertical: 14, gap: 4 },
  statValue: { fontSize: 17, fontFamily: 'Manrope_800ExtraBold', color: GlassColors.ink },
  statLabel: { fontSize: 10, fontFamily: 'Manrope_600SemiBold', color: GlassColors.inkSoft, opacity: 0.6 },
  content: { paddingHorizontal: 20, paddingBottom: 40 },
  emptyText: { fontSize: 13, fontFamily: 'Manrope_600SemiBold', color: GlassColors.inkSoft, opacity: 0.6, textAlign: 'center', paddingVertical: 40, lineHeight: 19 },
  row: { flexDirection: 'row', alignItems: 'center', padding: 14 },
  rowSubjects: { fontSize: 13.5, fontFamily: 'Manrope_800ExtraBold', color: GlassColors.ink },
  rowMeta: { fontSize: 11, fontFamily: 'Manrope_600SemiBold', color: GlassColors.inkSoft, opacity: 0.6, marginTop: 2 },
  rowScore: { fontSize: 16, fontFamily: 'Manrope_800ExtraBold', color: GlassColors.forest1 },
});

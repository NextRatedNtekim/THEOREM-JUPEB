import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Building2, Check, ChevronLeft } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassColors } from '../../constants/glass-colors';
import { useCombination } from '../../store/CombinationContext';
import { getSetupOptions } from '../../services/setup';
import { useAsync } from '../../hooks/useAsync';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/AsyncState';

/** Step 2. The university list is managed by admins in the CMS (it was a fixed list of 4 in the app). */
export default function UniversitySelectionScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { draft, setDraftUniversity } = useCombination();
  const { data, loading, error, reload } = useAsync(() => getSetupOptions(), []);
  const [selectedId, setSelectedId] = useState<string | null>(draft.university?.id ?? null);

  // Arrived here without choosing a track (e.g. the app was restarted mid-setup).
  const hasTrack = Boolean(draft.track);
  useEffect(() => {
    if (!hasTrack) router.replace('/combination/track');
  }, [hasTrack, router]);
  if (!hasTrack) return null;

  const universities = data?.universities ?? [];

  const handleContinue = () => {
    const chosen = universities.find((u) => u.id === selectedId);
    if (!chosen) return;
    setDraftUniversity(chosen);
    router.push('/combination/subjects');
  };

  return (
    <View style={styles.root}>
      <GlassBackground variant="brand" />
      <View style={[styles.topbar, { paddingTop: insets.top + 14 }]}>
        <Pressable style={styles.backBtn} onPress={() => (router.canGoBack() ? router.back() : router.replace('/combination/track'))}>
          <ChevronLeft size={18} color={GlassColors.ink} strokeWidth={2} />
        </Pressable>
        <Text style={styles.topbarTitle}>Your university</Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : universities.length === 0 ? (
        <EmptyState title="No universities yet" message="Universities will appear here once they are added." />
      ) : (
        <FlatList
          data={universities}
          keyExtractor={(u) => u.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => {
            const isSelected = item.id === selectedId;
            return (
              <Pressable style={[styles.row, isSelected && styles.rowSelected]} onPress={() => setSelectedId(item.id)}>
                <Building2 size={19} color={GlassColors.forest1} strokeWidth={2} />
                <Text style={styles.rowLabel}>{item.name}</Text>
                {isSelected && <Check size={16} color={GlassColors.forest1} strokeWidth={2.5} />}
              </Pressable>
            );
          }}
        />
      )}

      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        <Pressable style={[styles.ctaBtn, !selectedId && { opacity: 0.5 }]} disabled={!selectedId} onPress={handleContinue}>
          <Text style={styles.ctaLabel}>Continue</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: GlassColors.offWhite },
  topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 10 },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  topbarTitle: { fontSize: 17, fontFamily: 'Manrope_800ExtraBold', color: GlassColors.ink },
  list: { paddingHorizontal: 20, paddingTop: 10, gap: 10, paddingBottom: 100 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(255,255,255,0.6)', borderRadius: 16, padding: 15 },
  rowSelected: { backgroundColor: GlassColors.lime },
  rowLabel: { flex: 1, fontSize: 14, fontFamily: 'Manrope_700Bold', color: GlassColors.ink },
  footer: { paddingHorizontal: 20, paddingTop: 10 },
  errorText: { fontSize: 12, fontFamily: 'Manrope_600SemiBold', color: '#E5484D', marginBottom: 8, textAlign: 'center' },
  ctaBtn: { backgroundColor: GlassColors.lime, borderRadius: 18, paddingVertical: 16, alignItems: 'center' },
  ctaLabel: { fontSize: 14.5, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
});

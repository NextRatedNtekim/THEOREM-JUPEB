import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Check, ChevronLeft } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassColors } from '../../constants/glass-colors';
import { useCombination } from '../../store/CombinationContext';
import { getSetupOptions } from '../../services/setup';
import { ApiError, errorMessage } from '../../lib/api';
import { useAsync } from '../../hooks/useAsync';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/AsyncState';

/**
 * Step 3. The subjects offered are the ones admins filed under the chosen
 * track, and how many to pick (3 by default) is an admin setting.
 *
 * Confirming locks the combination for good, so the student is warned in a
 * pop-up first. (A student who already has a combination only sends a
 * change request from here — see CombinationContext.)
 */
export default function SubjectCombinationScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { draft, state, confirm, refresh } = useCombination();
  const { data, loading, error, reload } = useAsync(() => getSetupOptions(), []);
  const track = draft.track;
  const university = draft.university;
  const isChange = Boolean(state?.combination);

  const required = data?.subjectsPerCombination ?? 3;
  // Offered subjects come from the live track (admins may have edited it since it was chosen).
  const subjects = data?.tracks.find((t) => t.id === track?.id)?.subjects ?? track?.subjects ?? [];

  const current = state?.combination;
  const [selected, setSelected] = useState<string[]>(
    current && track && current.track.id === track.id ? current.subjects.map((s) => s.id) : []
  );
  const [finishing, setFinishing] = useState(false);
  const [finishError, setFinishError] = useState<string | null>(null);

  // Arrived without a track/university (e.g. the app was restarted mid-setup).
  const ready = Boolean(track && university);
  useEffect(() => {
    if (!ready) router.replace('/combination/track');
  }, [ready, router]);
  if (!track || !university) return null;

  const toggle = (id: string) => {
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((s) => s !== id);
      if (prev.length >= required) return prev;
      return [...prev, id];
    });
  };

  const submit = async () => {
    setFinishing(true);
    setFinishError(null);
    try {
      const outcome = await confirm({ trackId: track.id, universityId: university.id, subjectIds: selected });
      if (outcome === 'saved') {
        router.replace('/(tabs)');
      } else {
        Alert.alert('Request sent', 'An admin will review your change. Your current subjects stay the same until it is approved.', [
          { text: 'OK', onPress: () => router.replace('/profile/combination') },
        ]);
      }
    } catch (e) {
      if (e instanceof ApiError && e.code === 'COMBINATION_LOCKED') {
        // Set on another device (or just now): treat it as done.
        await refresh();
        router.replace('/(tabs)');
        return;
      }
      setFinishError(errorMessage(e, 'Could not save your choices. Please try again.'));
    } finally {
      setFinishing(false);
    }
  };

  const handleFinish = () => {
    if (selected.length !== required || finishing) return;
    if (isChange) {
      Alert.alert('Send change request?', 'An admin has to approve this. Your current subjects stay the same until they do. You can only ask for one change a month.', [
        { text: 'Go back', style: 'cancel' },
        { text: 'Send request', onPress: submit },
      ]);
    } else {
      Alert.alert(
        'Confirm your subject combination',
        "Note: your subject combination can't be changed after you confirm.\n\nIf you ever need a change, you can request one from your profile — it needs admin approval and is limited to once a month.",
        [
          { text: 'Go back', style: 'cancel' },
          { text: 'Confirm', onPress: submit },
        ]
      );
    }
  };

  return (
    <View style={styles.root}>
      <GlassBackground variant="brand" />
      <View style={[styles.topbar, { paddingTop: insets.top + 14 }]}>
        <Pressable style={styles.backBtn} onPress={() => (router.canGoBack() ? router.back() : router.replace('/combination/university'))}>
          <ChevronLeft size={18} color={GlassColors.ink} strokeWidth={2} />
        </Pressable>
        <Text style={styles.topbarTitle}>Choose {required} subjects</Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : subjects.length === 0 ? (
        <EmptyState title="No subjects yet" message="Subjects will appear here once they are added to this track." />
      ) : (
        <>
          <Text style={styles.helper}>
            {selected.length} of {required} selected · {track.name}
          </Text>
          <ScrollView contentContainerStyle={styles.list}>
            {subjects.map((subject) => {
              const isSelected = selected.includes(subject.id);
              return (
                <Pressable key={subject.id} style={[styles.row, isSelected && styles.rowSelected]} onPress={() => toggle(subject.id)}>
                  <View style={styles.codeBadge}>
                    <Text style={styles.codeBadgeLabel}>{subject.code ?? subject.name.slice(0, 3).toUpperCase()}</Text>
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
              style={[styles.ctaBtn, (selected.length !== required || finishing) && { opacity: 0.5 }]}
              disabled={selected.length !== required || finishing}
              onPress={handleFinish}
            >
              {finishing ? <ActivityIndicator color="#173404" /> : <Text style={styles.ctaLabel}>{isChange ? 'Request change' : 'Finish setup'}</Text>}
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
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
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

import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { Lock } from 'lucide-react-native';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassSurface } from '../../components/ui/GlassSurface';
import { GlassTopBar } from '../../components/ui/GlassTopBar';
import { ErrorState, LoadingState } from '../../components/ui/AsyncState';
import { useTheme } from '../../store/ThemeContext';
import { useCombination } from '../../store/CombinationContext';
import { errorMessage } from '../../lib/api';

const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '');

/**
 * The student's subject combination: locked once confirmed. Shows what
 * they chose, and lets them ask an admin for a change (once a month).
 */
export default function SubjectCombinationProfileScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { state, loading, error, refresh, cancelRequest, clearDraft } = useCombination();
  const [cancelling, setCancelling] = useState(false);

  const combination = state?.combination ?? null;
  const pending = state?.pendingRequest ?? null;
  const decision = state?.lastDecision ?? null;

  const startChange = () => {
    clearDraft();
    router.push('/combination/track');
  };

  const handleCancel = () => {
    Alert.alert('Cancel request?', 'Your current subjects stay as they are.', [
      { text: 'Keep request', style: 'cancel' },
      {
        text: 'Cancel request',
        style: 'destructive',
        onPress: async () => {
          setCancelling(true);
          try {
            await cancelRequest();
          } catch (e) {
            Alert.alert('Could not cancel', errorMessage(e));
          } finally {
            setCancelling(false);
          }
        },
      },
    ]);
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.offWhite }]}>
      <GlassBackground />
      <GlassTopBar title="Subject combination" />

      {loading && !state ? (
        <LoadingState />
      ) : error && !state ? (
        <ErrorState message={error} onRetry={refresh} />
      ) : !combination ? (
        <View style={styles.center}>
          <Text style={[styles.muted, { color: colors.inkSoft }]}>You haven&apos;t chosen your subjects yet.</Text>
          <Pressable style={[styles.cta, { backgroundColor: colors.lime }]} onPress={() => router.push('/combination/track')}>
            <Text style={styles.ctaLabel}>Choose subjects</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <GlassSurface borderRadius={20} style={{ marginBottom: 14 }}>
            <View style={styles.card}>
              <Label colors={colors}>Track</Label>
              <Text style={[styles.value, { color: colors.ink }]}>{combination.track.name}</Text>
              <Label colors={colors} top>University</Label>
              <Text style={[styles.value, { color: colors.ink }]}>{combination.university.name}</Text>
              <Label colors={colors} top>Subjects</Label>
              <View style={styles.chips}>
                {combination.subjects.map((s) => (
                  <View key={s.id} style={[styles.chip, { backgroundColor: colors.glassFillStrong }]}>
                    <Text style={[styles.chipText, { color: colors.ink }]}>{s.name}</Text>
                  </View>
                ))}
              </View>
            </View>
          </GlassSurface>

          <View style={styles.lockRow}>
            <Lock size={14} color={colors.inkSoft} strokeWidth={2} />
            <Text style={[styles.muted, { color: colors.inkSoft, flex: 1, textAlign: 'left' }]}>
              Your combination is locked. To change it, send a request — an admin has to approve it, and you can ask once a month.
            </Text>
          </View>

          {decision?.status === 'REJECTED' && !pending && (
            <Banner tone="bad" title="Your last request was not approved" body={decision.adminNote ?? undefined} />
          )}
          {decision?.status === 'APPROVED' && !pending && <Banner tone="good" title="Your last change was approved" />}

          {pending ? (
            <GlassSurface borderRadius={20} style={{ marginTop: 14 }}>
              <View style={styles.card}>
                <Text style={[styles.value, { color: colors.ink }]}>Change request waiting for approval</Text>
                <Text style={[styles.muted, { color: colors.inkSoft, textAlign: 'left', marginTop: 4 }]}>
                  Sent {fmt(pending.createdAt)} — {pending.track.name}, {pending.university.name}:{' '}
                  {pending.subjects.map((s) => s.name).join(', ')}
                </Text>
                <Pressable style={[styles.secondary, cancelling && { opacity: 0.5 }]} onPress={handleCancel} disabled={cancelling}>
                  {cancelling ? <ActivityIndicator size="small" color="#E24B4A" /> : <Text style={styles.secondaryLabel}>Cancel request</Text>}
                </Pressable>
              </View>
            </GlassSurface>
          ) : combination.canRequestChange ? (
            <Pressable style={[styles.cta, { backgroundColor: colors.lime, marginTop: 14 }]} onPress={startChange}>
              <Text style={styles.ctaLabel}>Request a change</Text>
            </Pressable>
          ) : (
            <Text style={[styles.muted, { color: colors.inkSoft, marginTop: 14 }]}>
              You can request another change after {fmt(combination.nextChangeAllowedAt)}.
            </Text>
          )}
        </ScrollView>
      )}
    </View>
  );
}

function Label({ children, colors, top }: { children: string; colors: { inkSoft: string }; top?: boolean }) {
  return <Text style={[styles.label, { color: colors.inkSoft }, top && { marginTop: 14 }]}>{children.toUpperCase()}</Text>;
}

function Banner({ tone, title, body }: { tone: 'good' | 'bad'; title: string; body?: string }) {
  return (
    <View style={[styles.banner, { backgroundColor: tone === 'good' ? 'rgba(110,154,44,0.18)' : 'rgba(229,72,77,0.12)' }]}>
      <Text style={[styles.bannerTitle, { color: tone === 'good' ? '#2F4A0E' : '#B42318' }]}>{title}</Text>
      {body ? <Text style={styles.bannerBody}>{body}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 60 },
  center: { alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16 },
  card: { padding: 18 },
  label: { fontSize: 11, fontFamily: 'Manrope_800ExtraBold', letterSpacing: 0.6, opacity: 0.7 },
  value: { fontSize: 15.5, fontFamily: 'Manrope_800ExtraBold', marginTop: 3 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  chip: { borderRadius: 12, paddingHorizontal: 12, paddingVertical: 7 },
  chipText: { fontSize: 13, fontFamily: 'Manrope_700Bold' },
  lockRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', paddingHorizontal: 4 },
  muted: { fontSize: 12.5, fontFamily: 'Manrope_600SemiBold', lineHeight: 18, textAlign: 'center' },
  cta: { borderRadius: 16, paddingVertical: 15, paddingHorizontal: 24, alignItems: 'center' },
  ctaLabel: { fontSize: 14.5, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
  secondary: { marginTop: 14, alignSelf: 'flex-start', paddingVertical: 8 },
  secondaryLabel: { fontSize: 13.5, fontFamily: 'Manrope_800ExtraBold', color: '#E24B4A' },
  banner: { borderRadius: 14, padding: 14, marginTop: 14, gap: 4 },
  bannerTitle: { fontSize: 13.5, fontFamily: 'Manrope_800ExtraBold' },
  bannerBody: { fontSize: 12.5, fontFamily: 'Manrope_600SemiBold', color: '#3A3F33' },
});

import React from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassColors } from '../../constants/glass-colors';
import { trackStyle } from '../../constants/trackStyle';
import { useCombination } from '../../store/CombinationContext';
import { getSetupOptions } from '../../services/setup';
import { useAsync } from '../../hooks/useAsync';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/AsyncState';

/**
 * Step 1 of setup. The three tracks (name, description, icon, colour) are
 * edited by admins in the CMS — they used to be hard-coded here. A student
 * who already has a combination only gets here to REQUEST a change.
 */
export default function TrackSelectionScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { setDraftTrack, state } = useCombination();
  const { data, loading, error, reload } = useAsync(() => getSetupOptions(true), []);
  const isChange = Boolean(state?.combination);

  return (
    <View style={styles.root}>
      <GlassBackground variant="brand" />
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 60 }]}>
        <Text style={styles.title}>{isChange ? 'Request a change' : 'Which track are you on?'}</Text>
        <Text style={styles.subtitle}>
          {isChange
            ? 'Pick the track for your new combination. An admin has to approve the change.'
            : 'This helps us show you the right subjects for your JUPEB combination.'}
        </Text>

        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : !data || data.tracks.length === 0 ? (
          <EmptyState title="Nothing to choose yet" message="Tracks will appear here once they are set up." />
        ) : (
          data.tracks.map((track) => {
            const { Icon, iconColor, iconBg } = trackStyle(track.icon, track.color);
            return (
              <Pressable
                key={track.id}
                style={styles.optionCard}
                onPress={() => {
                  setDraftTrack(track);
                  router.push('/combination/university');
                }}
              >
                <View style={[styles.iconWrap, { backgroundColor: iconBg }]}>
                  <Icon size={26} color={iconColor} strokeWidth={2} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.optionTitle}>{track.name}</Text>
                  <Text style={styles.optionSub}>{track.description}</Text>
                </View>
              </Pressable>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: GlassColors.offWhite },
  content: { flexGrow: 1, paddingHorizontal: 24, paddingBottom: 40 },
  title: { fontSize: 24, fontFamily: 'Manrope_800ExtraBold', color: GlassColors.ink, marginBottom: 10 },
  subtitle: { fontSize: 14, fontFamily: 'Manrope_600SemiBold', color: GlassColors.inkSoft, opacity: 0.7, lineHeight: 20, marginBottom: 32 },
  optionCard: { flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: 'rgba(255,255,255,0.65)', borderRadius: 22, padding: 18, marginBottom: 14 },
  iconWrap: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  optionTitle: { fontSize: 17, fontFamily: 'Manrope_800ExtraBold', color: GlassColors.ink, marginBottom: 3 },
  optionSub: { fontSize: 12.5, fontFamily: 'Manrope_600SemiBold', color: GlassColors.inkSoft, opacity: 0.65, lineHeight: 17 },
});

import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { FlaskConical, Landmark } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassColors } from '../../constants/glass-colors';
import { useStudentProfile } from '../../store/StudentProfileContext';

/**
 * First step of the post-auth combination setup (no mockup — built to
 * your description in chat): choose Arts or Science before picking a
 * university and subjects.
 */
export default function TrackSelectionScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { setTrack } = useStudentProfile();

  const choose = (track: 'science' | 'arts') => {
    setTrack(track);
    router.push('/combination/university');
  };

  return (
    <View style={styles.root}>
      <GlassBackground variant="brand" />
      <View style={[styles.content, { paddingTop: insets.top + 60 }]}>
        <Text style={styles.title}>Which track are you on?</Text>
        <Text style={styles.subtitle}>This helps us show you the right subjects for your JUPEB combination.</Text>

        <Pressable style={styles.optionCard} onPress={() => choose('science')}>
          <View style={[styles.iconWrap, { backgroundColor: 'rgba(159,203,46,0.35)' }]}>
            <FlaskConical size={26} color={GlassColors.forest1} strokeWidth={2} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.optionTitle}>Science</Text>
            <Text style={styles.optionSub}>Biology, Chemistry, Physics, Mathematics, Agric Science</Text>
          </View>
        </Pressable>

        <Pressable style={styles.optionCard} onPress={() => choose('arts')}>
          <View style={[styles.iconWrap, { backgroundColor: 'rgba(127,119,221,0.22)' }]}>
            <Landmark size={26} color="#534ab7" strokeWidth={2} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.optionTitle}>Arts</Text>
            <Text style={styles.optionSub}>Government, Economics, Literature, History, and more</Text>
          </View>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: GlassColors.offWhite },
  content: { flex: 1, paddingHorizontal: 24 },
  title: { fontSize: 24, fontFamily: 'Manrope_800ExtraBold', color: GlassColors.ink, marginBottom: 10 },
  subtitle: { fontSize: 14, fontFamily: 'Manrope_600SemiBold', color: GlassColors.inkSoft, opacity: 0.7, lineHeight: 20, marginBottom: 32 },

  optionCard: { flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: 'rgba(255,255,255,0.65)', borderRadius: 22, padding: 18, marginBottom: 14 },
  iconWrap: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  optionTitle: { fontSize: 17, fontFamily: 'Manrope_800ExtraBold', color: GlassColors.ink, marginBottom: 3 },
  optionSub: { fontSize: 12.5, fontFamily: 'Manrope_600SemiBold', color: GlassColors.inkSoft, opacity: 0.65, lineHeight: 17 },
});

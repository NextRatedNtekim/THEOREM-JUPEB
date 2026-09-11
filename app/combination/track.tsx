import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { FlaskConical, Landmark, Briefcase } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassColors } from '../../constants/glass-colors';
import { useStudentProfile } from '../../store/StudentProfileContext';
import type { AcademicCategory } from '../../lib/database.types';

const OPTIONS: {
  value: AcademicCategory;
  title: string;
  subtitle: string;
  icon: typeof FlaskConical;
  iconColor: string;
  iconBg: string;
}[] = [
  {
    value: 'science',
    title: 'Sciences',
    subtitle: 'Biology, Chemistry, Physics, Mathematics, Agric Science',
    icon: FlaskConical,
    iconColor: GlassColors.forest1,
    iconBg: 'rgba(159,203,46,0.35)',
  },
  {
    value: 'management-social',
    title: 'Management and Social Sciences',
    subtitle: 'Accounting, Business Studies, Economics, Government',
    icon: Briefcase,
    iconColor: '#B27A1E',
    iconBg: 'rgba(230,168,66,0.25)',
  },
  {
    value: 'arts-humanities',
    title: 'Arts and Humanities',
    subtitle: 'Literature, History, Languages, Religious Studies, Visual Arts',
    icon: Landmark,
    iconColor: '#534ab7',
    iconBg: 'rgba(127,119,221,0.22)',
  },
];

export default function TrackSelectionScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { setTrack } = useStudentProfile();
  const [savingValue, setSavingValue] = useState<AcademicCategory | null>(null);

  const choose = async (value: AcademicCategory) => {
    if (savingValue) return; // avoid double-taps while a save is in flight
    setSavingValue(value);
    try {
      await setTrack(value);
      router.push('/combination/university');
    } catch {
      // setTrack already surfaces its own error state; keep the user here
      // so they can retry rather than pushing forward on bad data.
    } finally {
      setSavingValue(null);
    }
  };

  return (
    <View style={styles.root}>
      <GlassBackground variant="brand" />
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 60 }]}>
        <Text style={styles.title}>Which track are you on?</Text>
        <Text style={styles.subtitle}>This helps us show you the right subjects for your JUPEB combination.</Text>

        {OPTIONS.map(({ value, title, subtitle, icon: Icon, iconColor, iconBg }) => (
          <Pressable
            key={value}
            style={[styles.optionCard, savingValue === value && styles.optionCardSaving]}
            onPress={() => choose(value)}
            disabled={!!savingValue}
          >
            <View style={[styles.iconWrap, { backgroundColor: iconBg }]}>
              <Icon size={26} color={iconColor} strokeWidth={2} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.optionTitle}>{title}</Text>
              <Text style={styles.optionSub}>{subtitle}</Text>
            </View>
          </Pressable>
        ))}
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
  optionCardSaving: { opacity: 0.6 },
  iconWrap: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  optionTitle: { fontSize: 17, fontFamily: 'Manrope_800ExtraBold', color: GlassColors.ink, marginBottom: 3 },
  optionSub: { fontSize: 12.5, fontFamily: 'Manrope_600SemiBold', color: GlassColors.inkSoft, opacity: 0.65, lineHeight: 17 },
});

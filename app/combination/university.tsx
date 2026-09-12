import React, { useState } from 'react';
import { View, Text, FlatList, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { Building2, Check, ChevronLeft } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassColors } from '../../constants/glass-colors';
import { useStudentProfile } from '../../store/StudentProfileContext';
import { MOCK_UNIVERSITIES } from '../../data/mockUniversities';

export default function UniversitySelectionScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { university, setUniversity } = useStudentProfile();
  const [selected, setSelected] = useState<string | null>(university);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const handleContinue = async () => {
    if (!selected || saving) return;
    setSaving(true);
    setSaveError(null);
    try {
      await setUniversity(selected);
      router.push('/combination/subjects');
    } catch {
      setSaveError('Could not save your university. Please try again.');
    } finally {
      setSaving(false);
    }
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

      <FlatList
        data={MOCK_UNIVERSITIES}
        keyExtractor={(u) => u}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => {
          const isSelected = item === selected;
          return (
            <Pressable style={[styles.row, isSelected && styles.rowSelected]} onPress={() => setSelected(item)}>
              <View style={styles.rowIcon}>
                <Building2 size={17} color={GlassColors.forest1} strokeWidth={2} />
              </View>
              <Text style={styles.rowLabel}>{item}</Text>
              {isSelected && <Check size={16} color={GlassColors.forest1} strokeWidth={2.5} />}
            </Pressable>
          );
        }}
      />

      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        {saveError ? <Text style={styles.errorText}>{saveError}</Text> : null}
        <Pressable
          style={[styles.ctaBtn, (!selected || saving) && { opacity: 0.5 }]}
          disabled={!selected || saving}
          onPress={handleContinue}
        >
          {saving ? <ActivityIndicator color="#173404" /> : <Text style={styles.ctaLabel}>Continue</Text>}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: GlassColors.offWhite },
  topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 10 },
  backBtn: { width: 40, height: 40, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.6)', alignItems: 'center', justifyContent: 'center' },
  topbarTitle: { fontSize: 17, fontFamily: 'Manrope_800ExtraBold', color: GlassColors.ink },
  list: { paddingHorizontal: 20, paddingTop: 10, gap: 10, paddingBottom: 100 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(255,255,255,0.6)', borderRadius: 16, padding: 15 },
  rowSelected: { backgroundColor: GlassColors.lime },
  rowIcon: { width: 34, height: 34, borderRadius: 11, backgroundColor: 'rgba(255,255,255,0.6)', alignItems: 'center', justifyContent: 'center' },
  rowLabel: { flex: 1, fontSize: 14, fontFamily: 'Manrope_700Bold', color: GlassColors.ink },
  footer: { paddingHorizontal: 20, paddingTop: 10 },
  errorText: { fontSize: 12, fontFamily: 'Manrope_600SemiBold', color: '#E5484D', marginBottom: 8, textAlign: 'center' },
  ctaBtn: { backgroundColor: GlassColors.lime, borderRadius: 18, paddingVertical: 16, alignItems: 'center' },
  ctaLabel: { fontSize: 14.5, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
});

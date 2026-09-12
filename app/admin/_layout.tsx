import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassColors } from '../../constants/glass-colors';
import { useStudentProfile } from '../../store/StudentProfileContext';

/**
 * This screen gate is a UX convenience, not the actual security
 * boundary — someone editing client JS can't grant themselves access
 * this way. The real enforcement is:
 *   - Postgres RLS on the `documents` table (only rows where
 *     profiles.is_admin = true can insert/update/delete)
 *   - The get-upload-url Edge Function re-checking is_admin itself
 *     server-side before ever issuing an R2 upload URL
 * So even if someone bypassed this screen, they'd hit real 403s.
 */
export default function AdminLayout() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { loading, isAdmin } = useStudentProfile();

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="small" color={GlassColors.forest1} />
      </View>
    );
  }

  if (!isAdmin) {
    return (
      <View style={[styles.center, { paddingTop: insets.top + 40 }]}>
        <Text style={styles.title}>Admin access required</Text>
        <Text style={styles.body}>This section is only available to THEOREM content admins.</Text>
        <Text style={styles.link} onPress={() => router.replace('/(tabs)')}>
          Back to app
        </Text>
      </View>
    );
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: GlassColors.offWhite, paddingHorizontal: 32 },
  title: { fontSize: 17, fontFamily: 'Manrope_800ExtraBold', color: GlassColors.ink, marginBottom: 8 },
  body: { fontSize: 13, fontFamily: 'Manrope_600SemiBold', color: GlassColors.inkSoft, textAlign: 'center', opacity: 0.7, marginBottom: 16 },
  link: { fontSize: 13, fontFamily: 'Manrope_800ExtraBold', color: GlassColors.forest1 },
});

import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../store/ThemeContext';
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
  const { colors } = useTheme();

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.offWhite }]}>
        <ActivityIndicator size="small" color={colors.forest1} />
      </View>
    );
  }

  if (!isAdmin) {
    return (
      <View style={[styles.center, { backgroundColor: colors.offWhite, paddingTop: insets.top + 40 }]}>
        <Text style={[styles.title, { color: colors.ink }]}>Admin access required</Text>
        <Text style={[styles.body, { color: colors.inkSoft }]}>This section is only available to THEOREM content admins.</Text>
        <Text style={[styles.link, { color: colors.forest1 }]} onPress={() => router.replace('/(tabs)')}>
          Back to app
        </Text>
      </View>
    );
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  title: { fontSize: 17, fontFamily: 'Manrope_800ExtraBold', marginBottom: 8 },
  body: { fontSize: 13, fontFamily: 'Manrope_600SemiBold', textAlign: 'center', opacity: 0.7, marginBottom: 16 },
  link: { fontSize: 13, fontFamily: 'Manrope_800ExtraBold' },
});

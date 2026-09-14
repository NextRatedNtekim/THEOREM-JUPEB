import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, Switch, Alert, Linking } from 'react-native';
import { useRouter } from 'expo-router';
import * as ScreenCapture from 'expo-screen-capture';
import { ShieldCheck, Download, FileText, ScrollText, Trash2, Globe, Mail } from 'lucide-react-native';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassSurface } from '../../components/ui/GlassSurface';
import { GlassTopBar } from '../../components/ui/GlassTopBar';
import { useTheme } from '../../store/ThemeContext';
import { useAuth } from '../../store/AuthContext';
import { usePremium } from '../../store/PremiumContext';
import { useStudentProfile } from '../../store/StudentProfileContext';
import { useCbtHistory } from '../../store/CbtHistoryContext';

/**
 * Matches Screen 30.
 *
 * "Signed in with Google" is now correct rather than assumed — reads
 * the real method from AuthContext (Google or Email, per the
 * confirmed auth scope).
 *
 * Screenshot-blocking toggle wired to real expo-screen-capture
 * (confirmed) — actually calls preventScreenCaptureAsync/
 * allowScreenCaptureAsync, so it's functional now even though no
 * "premium content" screen exists yet to scope it to.
 *
 * Privacy Policy / Terms of Service / "Download my data" have no real
 * URLs or backend — PLACEHOLDER, same convention as Community.
 */
export default function PrivacySecurityScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { method, email, signOut } = useAuth();
  const { resetPremium } = usePremium();
  const { reset: resetProfile } = useStudentProfile();
  const { clearHistory } = useCbtHistory();
  const [blockScreenshots, setBlockScreenshots] = useState(false);

  const toggleScreenshotBlock = async (value: boolean) => {
    setBlockScreenshots(value);
    if (value) {
      await ScreenCapture.preventScreenCaptureAsync();
    } else {
      await ScreenCapture.allowScreenCaptureAsync();
    }
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete my account',
      'This permanently deletes your account and all local data. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            // MOCK — no real backend account deletion yet; clears local state only.
            resetPremium();
            resetProfile();
            clearHistory();
            signOut();
            router.replace('/(auth)/welcome');
          },
        },
      ]
    );
  };

  const signInLabel = method === 'google' ? 'Signed in with Google' : method === 'email' ? `Signed in via email (${email})` : 'Not signed in';
  const SignInIcon = method === 'google' ? Globe : Mail;

  return (
    <View style={[styles.root, { backgroundColor: colors.offWhite }]}>
      <GlassBackground />
      <GlassTopBar title="Privacy & security" />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <GlassSurface borderRadius={16} style={{ marginBottom: 20 }}>
          <View style={styles.row}>
            <View style={styles.rowIcon}>
              <SignInIcon size={16} color={colors.forest1} strokeWidth={2} />
            </View>
            <Text style={[styles.rowLabel, { color: colors.ink }]}>{signInLabel}</Text>
          </View>
        </GlassSurface>

        <Text style={[styles.sectionLabel, { color: colors.inkSoft }]}>SECURITY</Text>
        <GlassSurface borderRadius={16} style={{ marginBottom: 20 }}>
          <View style={styles.row}>
            <View style={styles.rowIcon}>
              <ShieldCheck size={16} color={colors.forest1} strokeWidth={2} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowLabel, { color: colors.ink }]}>Block screenshots on premium content</Text>
              <Text style={[styles.rowSub, { color: colors.inkSoft }]}>Prevents screenshots/screen recording (PRD section 24)</Text>
            </View>
            <Switch value={blockScreenshots} onValueChange={toggleScreenshotBlock} trackColor={{ false: '#D5D5D5', true: colors.lime }} thumbColor="#fff" />
          </View>
        </GlassSurface>

        <Text style={[styles.sectionLabel, { color: colors.inkSoft }]}>YOUR DATA</Text>
        <View style={{ gap: 8, marginBottom: 20 }}>
          <ActionRow icon={Download} label="Download my data" onPress={() => Alert.alert('Coming soon', 'Data export requires a backend — not available yet.')} colors={colors} />
          <ActionRow icon={FileText} label="Privacy policy" onPress={() => Linking.openURL('https://theoremacademia.example/TODO-privacy-policy')} colors={colors} />
          <ActionRow icon={ScrollText} label="Terms of service" onPress={() => Linking.openURL('https://theoremacademia.example/TODO-terms')} colors={colors} />
        </View>

        <Pressable style={styles.deleteRow} onPress={handleDeleteAccount}>
          <Trash2 size={16} color="#E24B4A" strokeWidth={2} />
          <Text style={styles.deleteLabel}>Delete my account</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

function ActionRow({ icon: Icon, label, onPress, colors }: { icon: any; label: string; onPress: () => void; colors: any }) {
  return (
    <GlassSurface borderRadius={16}>
      <Pressable style={styles.row} onPress={onPress}>
        <View style={styles.rowIcon}>
          <Icon size={16} color={colors.forest1} strokeWidth={2} />
        </View>
        <Text style={[styles.rowLabel, { color: colors.ink }]}>{label}</Text>
      </Pressable>
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 40 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  rowIcon: { width: 32, height: 32, borderRadius: 10, backgroundColor: 'rgba(159,203,46,0.28)', alignItems: 'center', justifyContent: 'center' },
  rowLabel: { flex: 1, fontSize: 13, fontFamily: 'Manrope_700Bold' },
  rowSub: { fontSize: 11, fontFamily: 'Manrope_600SemiBold', opacity: 0.6, marginTop: 2 },
  sectionLabel: { fontSize: 12, fontFamily: 'Manrope_700Bold', opacity: 0.6, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.4 },
  deleteRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 16 },
  deleteLabel: { fontSize: 13.5, fontFamily: 'Manrope_700Bold', color: '#E24B4A' },
});

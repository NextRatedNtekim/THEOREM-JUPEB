import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, Alert, Linking } from 'react-native';
import { useRouter } from 'expo-router';
import { ShieldCheck, Download, FileText, ScrollText, Trash2, Globe, Mail } from 'lucide-react-native';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassSurface } from '../../components/ui/GlassSurface';
import { GlassTopBar } from '../../components/ui/GlassTopBar';
import { useTheme } from '../../store/ThemeContext';
import { useAuth } from '../../store/AuthContext';
import { useCbtHistory } from '../../store/CbtHistoryContext';
import { deleteAccount } from '../../services/account';
import { errorMessage } from '../../lib/api';
import { PRIVACY_POLICY_URL, TERMS_URL } from '../../constants/support';

/**
 * Matches Screen 30.
 *
 * "Signed in with Google" is now correct rather than assumed — reads
 * the real method from AuthContext (Google or Email, per the
 * confirmed auth scope).
 *
 * Screenshot blocking is NOT a setting any more: it is on for the whole app
 * at all times (see app/_layout.tsx), and this screen just says so.
 *
 * Privacy Policy / Terms rows appear only when their URLs are configured.
 */
export default function PrivacySecurityScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { method, email, signOut } = useAuth();


  const [deleting, setDeleting] = useState(false);

  // Real deletion: the CMS removes your exam history and push tokens and
  // deletes your sign-in account (which also removes your profile and
  // bookmarks). Payment records are kept for the receipts Paystack needs.
  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete my account',
      'This permanently deletes your account, exam history and saved items. Payment records are kept. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              await deleteAccount();
              await signOut();
              router.replace('/(auth)/welcome');
            } catch (e) {
              Alert.alert('Could not delete your account', errorMessage(e));
            } finally {
              setDeleting(false);
            }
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
              <Text style={[styles.rowLabel, { color: colors.ink }]}>Screenshots and screen recording are blocked</Text>
              <Text style={[styles.rowSub, { color: colors.inkSoft }]}>Always on, to protect study notes and questions. This can&apos;t be changed.</Text>
            </View>
          </View>
        </GlassSurface>

        {(PRIVACY_POLICY_URL || TERMS_URL) && <Text style={[styles.sectionLabel, { color: colors.inkSoft }]}>LEGAL</Text>}
        <View style={{ gap: 8, marginBottom: 20 }}>
          {PRIVACY_POLICY_URL && <ActionRow icon={FileText} label="Privacy policy" onPress={() => Linking.openURL(PRIVACY_POLICY_URL!)} colors={colors} />}
          {TERMS_URL && <ActionRow icon={ScrollText} label="Terms of service" onPress={() => Linking.openURL(TERMS_URL!)} colors={colors} />}
        </View>

        <Pressable style={[styles.deleteRow, deleting && { opacity: 0.5 }]} onPress={handleDeleteAccount} disabled={deleting}>
          <Trash2 size={16} color="#E24B4A" strokeWidth={2} />
          <Text style={styles.deleteLabel}>{deleting ? 'Deleting…' : 'Delete my account'}</Text>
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

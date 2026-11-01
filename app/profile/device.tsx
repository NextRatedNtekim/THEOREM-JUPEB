import React from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, Linking } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { ShieldAlert } from 'lucide-react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassSurface } from '../../components/ui/GlassSurface';
import { GlassTopBar } from '../../components/ui/GlassTopBar';
import { type GlassColorSet } from '../../constants/glass-colors';
import { useTheme } from '../../store/ThemeContext';
import { usePremium } from '../../store/PremiumContext';
import { useAuth } from '../../store/AuthContext';
import { supportWhatsAppUrl } from '../../constants/support';

/**
 * Matches Screen 29.
 *
 * Shows this phone's REAL model and OS (expo-device) and the account's
 * real premium status. The old screen claimed "Premium is bound to one
 * device" and showed a fake "MOCK-DEVICE-ID" — but the CMS ties premium to
 * the student's ACCOUNT (it works on any device they sign in on), so
 * that was untrue and has been removed, along with the "request device
 * change" / "report lost device" buttons that only showed a pretend
 * confirmation. Support is reached via WhatsApp when it's configured.
 */
export default function DeviceManagementScreen() {
  const { colors } = useTheme();
  const { isPremium } = usePremium();
  const { email } = useAuth();

  const deviceName = Device.deviceName ?? Device.modelName ?? 'Unknown device';
  const osLabel = `${Device.osName ?? 'Android'} ${Device.osVersion ?? ''}`.trim();
  const appVersion = Constants.expoConfig?.version ?? '—';
  const supportUrl = supportWhatsAppUrl(`Hi, I need help with my THEOREM account${email ? ` (${email})` : ''}.`);

  return (
    <View style={[styles.root, { backgroundColor: colors.offWhite }]}>
      <GlassBackground />
      <GlassTopBar title="Device management" />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <GlassSurface borderRadius={20} gradientColors={['rgba(159,203,46,0.5)', 'rgba(62,90,23,0.35)']} style={{ marginBottom: 20 }}>
          <View style={styles.deviceCard}>
            <View style={styles.deviceIcon}>
              <MaterialIcons name="smartphone" size={22} color="#173404" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.deviceName}>{deviceName}</Text>
              <Text style={styles.deviceMeta}>{osLabel}</Text>
            </View>
          </View>
        </GlassSurface>

        <GlassSurface borderRadius={18} style={{ marginBottom: 14 }}>
          <View style={styles.detailCard}>
            <DetailRow label="Signed in as" value={email ?? '—'} colors={colors} />
            <DetailRow label="Premium" value={isPremium ? 'Active on your account' : 'Not active'} colors={colors} />
            <DetailRow label="App version" value={appVersion} last colors={colors} />
          </View>
        </GlassSurface>

        <Text style={[styles.note, { color: colors.inkSoft }]}>
          Premium belongs to your account, so it works on any device you sign in on. If you lose your phone, sign in on your new one — and use Log out on this
          device whenever you want to remove your session from it.
        </Text>

        {supportUrl && (
          <View style={{ gap: 8, marginTop: 20 }}>
            <ActionRow icon={ShieldAlert} label="Contact support about a lost or stolen device" danger onPress={() => Linking.openURL(supportUrl)} colors={colors} />
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function DetailRow({ label, value, last, colors }: { label: string; value: string; last?: boolean; colors: GlassColorSet }) {
  return (
    <View style={[styles.detailRow, !last && styles.detailRowBorder]}>
      <Text style={[styles.detailLabel, { color: colors.inkSoft }]}>{label}</Text>
      <Text style={[styles.detailValue, { color: colors.ink }]}>{value}</Text>
    </View>
  );
}

function ActionRow({ icon: Icon, label, onPress, danger, colors }: { icon: any; label: string; onPress: () => void; danger?: boolean; colors: GlassColorSet }) {
  return (
    <GlassSurface borderRadius={16}>
      <Pressable style={styles.actionRow} onPress={onPress}>
        <View style={[styles.actionIcon, danger && { backgroundColor: 'rgba(226,75,74,0.18)' }]}>
          <Icon size={16} color={danger ? '#E24B4A' : colors.forest1} strokeWidth={2} />
        </View>
        <Text style={[styles.actionLabel, { color: colors.ink }, danger && { color: '#E24B4A' }]}>{label}</Text>
      </Pressable>
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 40 },
  deviceCard: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18 },
  deviceIcon: { width: 46, height: 46, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.5)', alignItems: 'center', justifyContent: 'center' },
  deviceName: { fontSize: 15, fontFamily: 'Manrope_800ExtraBold', color: '#0e1b03' },
  deviceMeta: { fontSize: 12, fontFamily: 'Manrope_600SemiBold', color: '#173404', opacity: 0.7, marginTop: 1 },
  detailCard: { padding: 16 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10 },
  detailRowBorder: { borderBottomWidth: 1, borderBottomColor: 'rgba(43,46,35,0.08)' },
  detailLabel: { fontSize: 12.5, fontFamily: 'Manrope_600SemiBold', opacity: 0.7 },
  detailValue: { fontSize: 12.5, fontFamily: 'Manrope_800ExtraBold', flexShrink: 1, textAlign: 'right', marginLeft: 12 },
  note: { fontSize: 11.5, fontFamily: 'Manrope_600SemiBold', opacity: 0.55, lineHeight: 17 },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  actionIcon: { width: 32, height: 32, borderRadius: 10, backgroundColor: 'rgba(159,203,46,0.28)', alignItems: 'center', justifyContent: 'center' },
  actionLabel: { fontSize: 13, fontFamily: 'Manrope_700Bold' },
});

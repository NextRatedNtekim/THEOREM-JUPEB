import React from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, Alert } from 'react-native';
import * as Device from 'expo-device';
import { ShieldAlert, RefreshCw } from 'lucide-react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassSurface } from '../../components/ui/GlassSurface';
import { GlassTopBar } from '../../components/ui/GlassTopBar';
import { type GlassColorSet } from '../../constants/glass-colors';
import { useTheme } from '../../store/ThemeContext';
import { usePremium } from '../../store/PremiumContext';

/**
 * Matches Screen 29.
 *
 * Real device model/OS via expo-device (confirmed) — no more faked
 * "Infinix Note 30". Device ID and premium-binding status stay MOCK:
 * those are inherently backend/entitlement concepts (PRD section 13)
 * that don't exist without a server.
 */
export default function DeviceManagementScreen() {
  const { colors } = useTheme();
  const { isPremium } = usePremium();

  const deviceName = Device.deviceName ?? Device.modelName ?? 'Unknown device';
  const osLabel = `${Device.osName ?? 'Android'} ${Device.osVersion ?? ''}`.trim();

  const handleRequestChange = () => {
    Alert.alert(
      'Request device change',
      'BACKEND TODO: this needs a real support workflow (PRD section 13, "Lost Device" policy) — submitting here is a mock confirmation only.',
      [{ text: 'OK' }]
    );
  };

  const handleReportLost = () => {
    Alert.alert('Report lost or stolen device', 'This will notify support to review your account for unauthorized access. Continue?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Report', style: 'destructive', onPress: () => Alert.alert('Reported', 'Support has been notified (mock — no backend yet).') },
    ]);
  };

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
            <DetailRow label="Premium binding" value={isPremium ? 'Bound to this device' : 'No active binding'} colors={colors} />
            <DetailRow label="Device ID" value="MOCK-DEVICE-ID (backend assigns this)" last colors={colors} />
          </View>
        </GlassSurface>

        <Text style={[styles.note, { color: colors.inkSoft }]}>
          Per PRD section 13, Premium is bound to one device at a time. Moving to a new device normally requires purchasing a new
          subscription — support can review genuine lost-device cases.
        </Text>

        <View style={{ gap: 8, marginTop: 20 }}>
          <ActionRow icon={RefreshCw} label="Request device change" onPress={handleRequestChange} colors={colors} />
          <ActionRow icon={ShieldAlert} label="Report lost or stolen device" danger onPress={handleReportLost} colors={colors} />
        </View>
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

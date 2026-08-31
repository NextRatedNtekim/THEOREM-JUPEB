import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, Switch, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import {
  Bell,
  Pencil,
  Crown,
  FileText,
  Smartphone,
  Lock,
  BellRing,
  CalendarClock,
  AlarmClock,
  Users,
  LogOut,
  ChevronRight,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassSurface } from '../../components/ui/GlassSurface';
import { GlassColors } from '../../constants/glass-colors';
import { usePremium } from '../../store/PremiumContext';

/**
 * Matches 22 Profile.
 *
 * Premium card handles both states — the mockup only shows the
 * "Active" version, so the free-user variant (prompting to upgrade)
 * is my own reasonable addition for when isPremium is false.
 *
 * "Community" row placement under SUPPORT is my own call too — the
 * Community screen (14) wasn't linked from anywhere else in the
 * provided designs, so it needed an entry point somewhere.
 *
 * Notification/reminder toggles are local UI state only (MOCK) — no
 * real push-notification wiring yet (PRD section 19).
 */
export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isPremium, expiresAt } = usePremium();
  const [pushNotifications, setPushNotifications] = useState(true);
  const [studyReminders, setStudyReminders] = useState(true);
  const [examCountdown, setExamCountdown] = useState(false);

  const expiryLabel = expiresAt
    ? expiresAt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    : null;

  const handleLogout = () => {
    Alert.alert('Log out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: () => router.replace('/(auth)/welcome') },
    ]);
  };

  return (
    <View style={styles.root}>
      <GlassBackground />
      <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
        <Text style={styles.h1}>Profile</Text>
        <GlassSurface borderRadius={14} style={styles.headerBtnSurface}>
          <Pressable style={styles.headerBtn}>
            <Bell size={18} color={GlassColors.ink} strokeWidth={2} />
            <View style={styles.bellDot} />
          </Pressable>
        </GlassSurface>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <GlassSurface borderRadius={20} style={{ marginBottom: 14 }}>
          <View style={styles.userRow}>
            {/* TODO: real avatar image, once accounts exist */}
            <View style={styles.avatar}>
              <Text style={styles.avatarLabel}>D</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.userName}>Dennis Okon</Text>
              <Text style={styles.userEmail}>dennis.okon@gmail.com</Text>
            </View>
            <Pressable style={styles.editBtn}>
              <Pencil size={15} color={GlassColors.ink} strokeWidth={2} />
            </Pressable>
          </View>
        </GlassSurface>

        {isPremium ? (
          <GlassSurface tint="dark" gradientColors={['rgba(18,20,15,0.6)', 'rgba(43,46,35,0.4)']} borderRadius={20} style={{ marginBottom: 20 }}>
            <View style={styles.premiumRow}>
              <View style={styles.premiumIcon}>
                <Crown size={17} color="#173404" strokeWidth={2} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.premiumTitle}>THEOREM Premium</Text>
                <Text style={styles.premiumSub}>Active until {expiryLabel}</Text>
              </View>
              <View style={styles.activeBadge}>
                <Text style={styles.activeBadgeLabel}>ACTIVE</Text>
              </View>
            </View>
          </GlassSurface>
        ) : (
          <GlassSurface borderRadius={20} style={{ marginBottom: 20 }}>
            <Pressable style={styles.premiumRow} onPress={() => router.push('/premium/upgrade')}>
              <View style={[styles.premiumIcon, { backgroundColor: 'rgba(159,203,46,0.3)' }]}>
                <Crown size={17} color="#173404" strokeWidth={2} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.premiumTitle, { color: GlassColors.ink }]}>Upgrade to Premium</Text>
                <Text style={[styles.premiumSub, { color: GlassColors.inkSoft, opacity: 0.6 }]}>₦4,000 for 9 months of full access</Text>
              </View>
              <ChevronRight size={16} color={GlassColors.inkSoft} strokeWidth={2} opacity={0.4} />
            </Pressable>
          </GlassSurface>
        )}

        <Text style={styles.sectionLabel}>ACCOUNT</Text>
        <View style={{ gap: 8, marginBottom: 20 }}>
          <SettingsRow icon={FileText} label="Subscription & payments" tint="rgba(110,154,44,0.28)" iconColor="#173404" onPress={() => {}} />
          <SettingsRow icon={Smartphone} label="Device management" tint="rgba(55,138,221,0.2)" iconColor="#185fa5" onPress={() => {}} />
          <SettingsRow icon={Lock} label="Privacy & security" tint="rgba(127,119,221,0.22)" iconColor="#534ab7" onPress={() => {}} />
        </View>

        <Text style={styles.sectionLabel}>PREFERENCES</Text>
        <View style={{ gap: 8, marginBottom: 20 }}>
          <ToggleRow icon={BellRing} label="Push notifications" tint="rgba(250,199,117,0.32)" iconColor="#854f0b" value={pushNotifications} onChange={setPushNotifications} />
          <ToggleRow icon={CalendarClock} label="Study reminders" tint="rgba(250,199,117,0.32)" iconColor="#854f0b" value={studyReminders} onChange={setStudyReminders} />
          <ToggleRow icon={AlarmClock} label="Exam countdown alerts" tint="rgba(250,199,117,0.32)" iconColor="#854f0b" value={examCountdown} onChange={setExamCountdown} />
        </View>

        <Text style={styles.sectionLabel}>SUPPORT</Text>
        <View style={{ gap: 8, marginBottom: 20 }}>
          <SettingsRow icon={Users} label="Community" tint="rgba(110,154,44,0.28)" iconColor="#173404" onPress={() => router.push('/community')} />
        </View>

        <Pressable style={styles.logoutRow} onPress={handleLogout}>
          <LogOut size={16} color="#E24B4A" strokeWidth={2} />
          <Text style={styles.logoutLabel}>Log out</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

function SettingsRow({ icon: Icon, label, tint, iconColor, onPress }: { icon: any; label: string; tint: string; iconColor: string; onPress: () => void }) {
  return (
    <GlassSurface borderRadius={16}>
      <Pressable style={styles.settingsRow} onPress={onPress}>
        <View style={[styles.settingsIcon, { backgroundColor: tint }]}>
          <Icon size={16} color={iconColor} strokeWidth={2} />
        </View>
        <Text style={styles.settingsLabel}>{label}</Text>
        <ChevronRight size={15} color={GlassColors.inkSoft} strokeWidth={2} opacity={0.4} />
      </Pressable>
    </GlassSurface>
  );
}

function ToggleRow({ icon: Icon, label, tint, iconColor, value, onChange }: { icon: any; label: string; tint: string; iconColor: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <GlassSurface borderRadius={16}>
      <View style={styles.settingsRow}>
        <View style={[styles.settingsIcon, { backgroundColor: tint }]}>
          <Icon size={16} color={iconColor} strokeWidth={2} />
        </View>
        <Text style={styles.settingsLabel}>{label}</Text>
        <Switch
          value={value}
          onValueChange={onChange}
          trackColor={{ false: '#D5D5D5', true: GlassColors.lime }}
          thumbColor="#fff"
        />
      </View>
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: GlassColors.offWhite },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 12 },
  h1: { fontSize: 24, fontFamily: 'Manrope_800ExtraBold', color: GlassColors.ink },
  headerBtnSurface: { width: 42, height: 42 },
  headerBtn: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  bellDot: { position: 'absolute', top: 9, right: 10, width: 7, height: 7, borderRadius: 4, backgroundColor: '#E24B4A', borderWidth: 1.5, borderColor: '#fff' },

  content: { paddingHorizontal: 20, paddingBottom: 130 },

  userRow: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  avatar: { width: 50, height: 50, borderRadius: 16, backgroundColor: GlassColors.lime, alignItems: 'center', justifyContent: 'center' },
  avatarLabel: { fontSize: 19, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
  userName: { fontSize: 15.5, fontFamily: 'Manrope_800ExtraBold', color: GlassColors.ink },
  userEmail: { fontSize: 12, fontFamily: 'Manrope_600SemiBold', color: GlassColors.inkSoft, opacity: 0.6, marginTop: 1 },
  editBtn: { width: 34, height: 34, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.6)', alignItems: 'center', justifyContent: 'center' },

  premiumRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  premiumIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: GlassColors.lime, alignItems: 'center', justifyContent: 'center' },
  premiumTitle: { fontSize: 14, fontFamily: 'Manrope_800ExtraBold', color: '#fff' },
  premiumSub: { fontSize: 11.5, fontFamily: 'Manrope_600SemiBold', color: 'rgba(255,255,255,0.6)', marginTop: 1 },
  activeBadge: { backgroundColor: GlassColors.lime, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  activeBadgeLabel: { fontSize: 10, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },

  sectionLabel: { fontSize: 12, fontFamily: 'Manrope_700Bold', color: GlassColors.inkSoft, opacity: 0.6, marginBottom: 10, marginHorizontal: 2, textTransform: 'uppercase', letterSpacing: 0.4 },

  settingsRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  settingsIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  settingsLabel: { flex: 1, fontSize: 13.5, fontFamily: 'Manrope_800ExtraBold', color: GlassColors.ink },

  logoutRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 16 },
  logoutLabel: { fontSize: 13.5, fontFamily: 'Manrope_700Bold', color: '#E24B4A' },
});

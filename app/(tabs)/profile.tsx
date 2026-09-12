import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, Switch, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { Bell, Pencil, Crown, FileText, Lock, BellRing, CalendarClock, AlarmClock, Users, LogOut, ChevronRight, GraduationCap, Sun, Moon, SmartphoneNfc, FileStack } from 'lucide-react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassSurface } from '../../components/ui/GlassSurface';
import { Avatar } from '../../components/ui/Avatar';
import { GlassColors, type GlassColorSet } from '../../constants/glass-colors';
import { usePremium } from '../../store/PremiumContext';
import { useAuth } from '../../store/AuthContext';
import { useStudentProfile } from '../../store/StudentProfileContext';
import { useNotifications } from '../../store/NotificationsContext';
import { useTheme, type ThemePreference } from '../../store/ThemeContext';

// Adapts a Material Icons glyph to the {size, color} prop shape
// SettingsRow/ToggleRow expect from Lucide icons, so Device management
// (the one row required to use Material Icons per the icon-system spec)
// can share the same row component as the rest.
function DeviceManagementIcon({ size, color }: { size: number; color: string }) {
  return <MaterialIcons name="smartphone" size={size} color={color} />;
}

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { isPremium, expiresAt, syncFromServer } = usePremium();
  const { email, signOut } = useAuth();
  const {
    loading: profileLoading,
    error: profileError,
    displayName,
    avatarUrl,
    university,
    isPremium: isPremiumOnServer,
    isAdmin,
    setAvatarUrl,
  } = useStudentProfile();
  const { unreadCount } = useNotifications();
  const [pushNotifications, setPushNotifications] = useState(true);
  const [studyReminders, setStudyReminders] = useState(true);
  const [examCountdown, setExamCountdown] = useState(false);

  // Reflect whatever the DB says for is_premium (e.g. a future Paystack
  // webhook flipping it) into the local premium UI state — see
  // PremiumContext for why real entitlement isn't fully wired yet.
  useEffect(() => {
    if (!profileLoading) syncFromServer(isPremiumOnServer);
  }, [profileLoading, isPremiumOnServer, syncFromServer]);

  const expiryLabel = expiresAt ? expiresAt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : null;
  const resolvedName = displayName || (email ? email.split('@')[0] : 'Student');
  const initials = resolvedName.slice(0, 1).toUpperCase();

  const handleLogout = () => {
    Alert.alert('Log out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: async () => { await signOut(); router.replace('/(auth)/welcome'); } },
    ]);
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.offWhite }]}>
      <GlassBackground />
      <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
        <Text style={[styles.h1, { color: colors.ink }]}>Profile</Text>
        <GlassSurface borderRadius={14} style={styles.headerBtnSurface}>
          <Pressable style={styles.headerBtn} onPress={() => router.push('/notifications')}>
            <Bell size={18} color={colors.ink} strokeWidth={2} />
            {unreadCount > 0 && <View style={styles.bellDot} />}
          </Pressable>
        </GlassSurface>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {profileError ? (
          <GlassSurface borderRadius={16} style={{ marginBottom: 14 }}>
            <Text style={styles.errorText}>{profileError}</Text>
          </GlassSurface>
        ) : null}

        <GlassSurface borderRadius={20} style={{ marginBottom: 14 }}>
          <View style={styles.userRow}>
            <Avatar avatarUrl={avatarUrl} initials={initials} onUploaded={setAvatarUrl} />
            <View style={{ flex: 1 }}>
              {profileLoading ? (
                <ActivityIndicator size="small" color={colors.forest1} style={{ alignSelf: 'flex-start' }} />
              ) : (
                <>
                  <Text style={[styles.userName, { color: colors.ink }]}>{resolvedName}</Text>
                  <Text style={[styles.userEmail, { color: colors.inkSoft }]}>{email ?? ''}</Text>
                  {university ? (
                    <View style={styles.universityRow}>
                      <GraduationCap size={11} color={colors.inkSoft} strokeWidth={2} />
                      <Text style={[styles.universityText, { color: colors.inkSoft }]}>{university}</Text>
                    </View>
                  ) : null}
                </>
              )}
            </View>
            <Pressable style={styles.editBtn}>
              <Pencil size={15} color={colors.ink} strokeWidth={2} />
            </Pressable>
          </View>
        </GlassSurface>

        {isPremium ? (
          <GlassSurface tint="dark" gradientColors={['rgba(18,20,15,0.6)', 'rgba(43,46,35,0.4)']} borderRadius={20} style={{ marginBottom: 20 }}>
            <Pressable style={styles.premiumRow} onPress={() => router.push('/profile/subscription')}>
              <View style={[styles.premiumIcon, { backgroundColor: colors.lime }]}>
                <Crown size={17} color="#173404" strokeWidth={2} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.premiumTitle}>THEOREM Premium</Text>
                <Text style={styles.premiumSub}>{expiryLabel ? `Active until ${expiryLabel}` : 'Active'}</Text>
              </View>
              <View style={[styles.activeBadge, { backgroundColor: colors.lime }]}>
                <Text style={styles.activeBadgeLabel}>ACTIVE</Text>
              </View>
            </Pressable>
          </GlassSurface>
        ) : (
          <GlassSurface borderRadius={20} style={{ marginBottom: 20 }}>
            <Pressable style={styles.premiumRow} onPress={() => router.push('/premium/upgrade')}>
              <View style={[styles.premiumIcon, { backgroundColor: 'rgba(159,203,46,0.3)' }]}>
                <Crown size={17} color="#173404" strokeWidth={2} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.premiumTitle, { color: colors.ink }]}>Upgrade to Premium</Text>
                <Text style={[styles.premiumSub, { color: colors.inkSoft, opacity: 0.6 }]}>₦4,000 for 9 months of full access</Text>
              </View>
              <ChevronRight size={16} color={colors.inkSoft} strokeWidth={2} opacity={0.4} />
            </Pressable>
          </GlassSurface>
        )}

        <Text style={[styles.sectionLabel, { color: colors.inkSoft }]}>ACCOUNT</Text>
        <View style={{ gap: 8, marginBottom: 20 }}>
          <SettingsRow icon={FileText} label="Subscription & payments" tint="rgba(110,154,44,0.28)" iconColor="#173404" onPress={() => router.push('/profile/subscription')} colors={colors} />
          <SettingsRow icon={DeviceManagementIcon} label="Device management" tint="rgba(55,138,221,0.2)" iconColor="#185fa5" onPress={() => router.push('/profile/device')} colors={colors} />
          <SettingsRow icon={Lock} label="Privacy & security" tint="rgba(127,119,221,0.22)" iconColor="#534ab7" onPress={() => router.push('/profile/privacy')} colors={colors} />
        </View>

        <Text style={[styles.sectionLabel, { color: colors.inkSoft }]}>APPEARANCE</Text>
        <View style={{ marginBottom: 20 }}>
          <ThemeRow colors={colors} />
        </View>

        <Text style={[styles.sectionLabel, { color: colors.inkSoft }]}>PREFERENCES</Text>
        <View style={{ gap: 8, marginBottom: 20 }}>
          <ToggleRow icon={BellRing} label="Push notifications" tint="rgba(250,199,117,0.32)" iconColor="#854f0b" value={pushNotifications} onChange={setPushNotifications} colors={colors} />
          <ToggleRow icon={CalendarClock} label="Study reminders" tint="rgba(250,199,117,0.32)" iconColor="#854f0b" value={studyReminders} onChange={setStudyReminders} colors={colors} />
          <ToggleRow icon={AlarmClock} label="Exam countdown alerts" tint="rgba(250,199,117,0.32)" iconColor="#854f0b" value={examCountdown} onChange={setExamCountdown} colors={colors} />
        </View>

        {isAdmin && (
          <>
            <Text style={[styles.sectionLabel, { color: colors.inkSoft }]}>ADMIN</Text>
            <View style={{ gap: 8, marginBottom: 20 }}>
              <SettingsRow icon={FileStack} label="Manage content" tint="rgba(226,75,74,0.18)" iconColor="#E24B4A" onPress={() => router.push('/admin')} colors={colors} />
            </View>
          </>
        )}

        <Text style={[styles.sectionLabel, { color: colors.inkSoft }]}>SUPPORT</Text>
        <View style={{ gap: 8, marginBottom: 20 }}>
          <SettingsRow icon={Users} label="Community" tint="rgba(110,154,44,0.28)" iconColor="#173404" onPress={() => router.push('/community')} colors={colors} />
        </View>

        <Pressable style={styles.logoutRow} onPress={handleLogout}>
          <LogOut size={16} color="#E24B4A" strokeWidth={2} />
          <Text style={styles.logoutLabel}>Log out</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

/** Light / Dark / System — a device display preference, not a toggle. */
function ThemeRow({ colors }: { colors: GlassColorSet }) {
  const { preference, setPreference } = useTheme();
  const options: { value: ThemePreference; label: string; icon: any }[] = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'system', label: 'System', icon: SmartphoneNfc },
  ];

  return (
    <GlassSurface borderRadius={16}>
      <View style={styles.themeRow}>
        {options.map(({ value, label, icon: Icon }) => {
          const selected = preference === value;
          return (
            <Pressable
              key={value}
              style={[styles.themeOption, selected && { backgroundColor: colors.lime }]}
              onPress={() => setPreference(value)}
            >
              <Icon size={15} color={selected ? '#173404' : colors.inkSoft} strokeWidth={2} />
              <Text style={[styles.themeOptionLabel, { color: selected ? '#173404' : colors.inkSoft }]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </GlassSurface>
  );
}

function SettingsRow({
  icon: Icon,
  label,
  tint,
  iconColor,
  onPress,
  colors,
}: {
  icon: any;
  label: string;
  tint: string;
  iconColor: string;
  onPress: () => void;
  colors: GlassColorSet;
}) {
  return (
    <GlassSurface borderRadius={16}>
      <Pressable style={styles.settingsRow} onPress={onPress}>
        <View style={[styles.settingsIcon, { backgroundColor: tint }]}>
          <Icon size={16} color={iconColor} strokeWidth={2} />
        </View>
        <Text style={[styles.settingsLabel, { color: colors.ink }]}>{label}</Text>
        <ChevronRight size={15} color={colors.inkSoft} strokeWidth={2} opacity={0.4} />
      </Pressable>
    </GlassSurface>
  );
}

function ToggleRow({
  icon: Icon,
  label,
  tint,
  iconColor,
  value,
  onChange,
  colors,
}: {
  icon: any;
  label: string;
  tint: string;
  iconColor: string;
  value: boolean;
  onChange: (v: boolean) => void;
  colors: GlassColorSet;
}) {
  return (
    <GlassSurface borderRadius={16}>
      <View style={styles.settingsRow}>
        <View style={[styles.settingsIcon, { backgroundColor: tint }]}>
          <Icon size={16} color={iconColor} strokeWidth={2} />
        </View>
        <Text style={[styles.settingsLabel, { color: colors.ink }]}>{label}</Text>
        <Switch value={value} onValueChange={onChange} trackColor={{ false: '#D5D5D5', true: colors.lime }} thumbColor="#fff" />
      </View>
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 12 },
  h1: { fontSize: 24, fontFamily: 'Manrope_800ExtraBold' },
  headerBtnSurface: { width: 42, height: 42 },
  headerBtn: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  bellDot: { position: 'absolute', top: 9, right: 10, width: 7, height: 7, borderRadius: 4, backgroundColor: '#E24B4A', borderWidth: 1.5, borderColor: '#fff' },
  content: { paddingHorizontal: 20, paddingBottom: 130 },
  errorText: { fontSize: 12, fontFamily: 'Manrope_600SemiBold', color: '#E5484D', padding: 14 },
  userRow: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  userName: { fontSize: 15.5, fontFamily: 'Manrope_800ExtraBold' },
  userEmail: { fontSize: 12, fontFamily: 'Manrope_600SemiBold', opacity: 0.6, marginTop: 1 },
  universityRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  universityText: { fontSize: 11, fontFamily: 'Manrope_600SemiBold', opacity: 0.7 },
  editBtn: { width: 34, height: 34, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.6)', alignItems: 'center', justifyContent: 'center' },
  premiumRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  premiumIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  premiumTitle: { fontSize: 14, fontFamily: 'Manrope_800ExtraBold', color: '#fff' },
  premiumSub: { fontSize: 11.5, fontFamily: 'Manrope_600SemiBold', color: 'rgba(255,255,255,0.6)', marginTop: 1 },
  activeBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  activeBadgeLabel: { fontSize: 10, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
  sectionLabel: { fontSize: 12, fontFamily: 'Manrope_700Bold', opacity: 0.6, marginBottom: 10, marginHorizontal: 2, textTransform: 'uppercase', letterSpacing: 0.4 },
  settingsRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  settingsIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  settingsLabel: { flex: 1, fontSize: 13.5, fontFamily: 'Manrope_800ExtraBold' },
  themeRow: { flexDirection: 'row', padding: 6, gap: 6 },
  themeOption: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 12 },
  themeOptionLabel: { fontSize: 12, fontFamily: 'Manrope_800ExtraBold' },
  logoutRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 16 },
  logoutLabel: { fontSize: 13.5, fontFamily: 'Manrope_700Bold', color: '#E24B4A' },
});

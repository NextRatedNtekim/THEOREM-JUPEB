import React, { useEffect, useState } from 'react';
import * as Notifications from 'expo-notifications';
import { View, Text, ScrollView, Pressable, StyleSheet, Switch, Alert, ActivityIndicator, Modal, TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import { Bell, Pencil, Crown, FileText, Lock, BellRing, Users, LogOut, ChevronRight, GraduationCap, Sun, Moon, SmartphoneNfc } from 'lucide-react-native';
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
import { registerForPush, unregisterPush } from '../../lib/push';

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
  const { isPremium, expiresAt } = usePremium();
  const { email, signOut } = useAuth();
  const {
    loading: profileLoading,
    error: profileError,
    displayName,
    avatarUrl,
    university,
    setAvatarUrl,
    setDisplayName,
  } = useStudentProfile();
  const { unreadCount } = useNotifications();
  const [pushNotifications, setPushNotifications] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);

  // The push toggle reflects the REAL OS permission for notifications
  // (it used to be a switch wired to nothing).
  useEffect(() => {
    Notifications.getPermissionsAsync()
      .then((p) => setPushNotifications(p.status === 'granted'))
      .catch(() => {});
  }, []);

  const handlePushToggle = async (next: boolean) => {
    setPushNotifications(next);
    if (next) {
      await registerForPush();
      const p = await Notifications.getPermissionsAsync();
      if (p.status !== 'granted') {
        setPushNotifications(false);
        Alert.alert('Notifications are off', 'Allow notifications for THEOREM in your phone settings to receive updates.');
      }
    } else {
      await unregisterPush();
    }
  };

  const expiryLabel = expiresAt ? expiresAt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : null;
  const resolvedName = displayName || (email ? email.split('@')[0] : 'Student');
  const initials = resolvedName.slice(0, 1).toUpperCase();

  const handleLogout = () => {
    if (signingOut) return;
    Alert.alert('Log out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log out',
        style: 'destructive',
        onPress: async () => {
          setSigningOut(true);
          try {
            // Ends the session, clears cached content and detaches this
            // device from push. The root AuthGate then returns the app
            // to the welcome screen; the explicit replace below just
            // makes it immediate.
            await signOut();
            router.replace('/(auth)/welcome');
          } catch {
            Alert.alert('Could not log out', 'Please check your connection and try again.');
          } finally {
            setSigningOut(false);
          }
        },
      },
    ]);
  };

  const openNameEditor = () => {
    setNameDraft(displayName ?? '');
    setNameError(null);
    setEditingName(true);
  };

  const saveName = async () => {
    const name = nameDraft.trim();
    if (name.length < 2) {
      setNameError('Enter at least 2 characters.');
      return;
    }
    try {
      await setDisplayName(name);
      setEditingName(false);
    } catch {
      setNameError('Could not save your name. Please try again.');
    }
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
            <Pressable style={styles.editBtn} onPress={openNameEditor} accessibilityLabel="Edit your name">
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
          <SettingsRow icon={GraduationCap} label="Subject combination" tint="rgba(159,203,46,0.3)" iconColor="#173404" onPress={() => router.push('/profile/combination')} colors={colors} />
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
          <ToggleRow icon={BellRing} label="Push notifications" tint="rgba(250,199,117,0.32)" iconColor="#854f0b" value={pushNotifications} onChange={handlePushToggle} colors={colors} />
        </View>

        <Text style={[styles.sectionLabel, { color: colors.inkSoft }]}>SUPPORT</Text>
        <View style={{ gap: 8, marginBottom: 20 }}>
          <SettingsRow icon={Users} label="Community" tint="rgba(110,154,44,0.28)" iconColor="#173404" onPress={() => router.push('/community')} colors={colors} />
        </View>

        <Pressable style={[styles.logoutRow, signingOut && { opacity: 0.5 }]} onPress={handleLogout} disabled={signingOut}>
          {signingOut ? <ActivityIndicator size="small" color="#E24B4A" /> : <LogOut size={16} color="#E24B4A" strokeWidth={2} />}
          <Text style={styles.logoutLabel}>{signingOut ? 'Logging out…' : 'Log out'}</Text>
        </Pressable>
      </ScrollView>

      <Modal visible={editingName} transparent animationType="fade" onRequestClose={() => setEditingName(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setEditingName(false)}>
          <Pressable style={[styles.modalCard, { backgroundColor: colors.offWhite }]} onPress={(e) => e.stopPropagation()}>
            <Text style={[styles.modalTitle, { color: colors.ink }]}>Your name</Text>
            <TextInput
              value={nameDraft}
              onChangeText={setNameDraft}
              autoFocus
              maxLength={40}
              placeholder="Display name"
              placeholderTextColor={colors.inkSoft}
              style={[styles.modalInput, { color: colors.ink, borderColor: colors.inkSoft }]}
            />
            {nameError ? <Text style={styles.errorText}>{nameError}</Text> : null}
            <View style={styles.modalActions}>
              <Pressable onPress={() => setEditingName(false)} style={styles.modalBtn}>
                <Text style={[styles.modalBtnLabel, { color: colors.inkSoft }]}>Cancel</Text>
              </Pressable>
              <Pressable onPress={saveName} style={[styles.modalBtn, { backgroundColor: colors.lime }]}>
                <Text style={[styles.modalBtnLabel, { color: '#173404' }]}>Save</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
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
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(18,20,15,0.45)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  modalCard: { width: '100%', borderRadius: 22, padding: 20 },
  modalTitle: { fontSize: 16, fontFamily: 'Manrope_800ExtraBold', marginBottom: 12 },
  modalInput: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, fontFamily: 'Manrope_600SemiBold' },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 16 },
  modalBtn: { borderRadius: 12, paddingHorizontal: 18, paddingVertical: 10 },
  modalBtnLabel: { fontSize: 13.5, fontFamily: 'Manrope_800ExtraBold' },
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
  editBtn: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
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

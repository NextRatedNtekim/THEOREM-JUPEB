import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, Linking, Modal } from 'react-native';
import { Camera, PlayCircle, AtSign, MessageCircle, Building2, ChevronRight, Music2, Check, Send } from 'lucide-react-native';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassSurface } from '../../components/ui/GlassSurface';
import { GlassTopBar } from '../../components/ui/GlassTopBar';
import { StaticGlassTabBar } from '../../components/ui/StaticGlassTabBar';
import { useTheme } from '../../store/ThemeContext';
import { useStudentProfile } from '../../store/StudentProfileContext';
import { MOCK_UNIVERSITIES } from '../../data/mockUniversities';

/**
 * Real values wired: X, YouTube, WhatsApp channel, Telegram, and the
 * user's own university (was previously always defaulting to
 * MOCK_UNIVERSITIES[0] regardless of who was signed in — fixed).
 * Still PLACEHOLDER: Instagram handle, TikTok handle, WhatsApp GROUP
 * invite link (only got a "channel" link), the switcher's university
 * list (still the same 4-entry mock list pending a real list).
 *
 * lucide-react-native v1 removed brand/logo icons — generic stand-ins:
 * Camera (Instagram), PlayCircle (YouTube), AtSign (X), Send (Telegram),
 * Music2 (TikTok).
 */
const SOCIAL_LINKS = [
  { key: 'instagram', icon: Camera, label: 'Instagram', handle: '@theorem_academia', url: 'https://instagram.com/TODO_HANDLE' },
  { key: 'x', icon: AtSign, label: 'X (Twitter)', handle: '@TheoremAcademia', url: 'https://x.com/TheoremAcademia' },
  { key: 'youtube', icon: PlayCircle, label: 'YouTube', handle: '@TheoremAcademia', url: 'https://www.youtube.com/@TheoremAcademia' },
  { key: 'telegram', icon: Send, label: 'Telegram', handle: 'theoremacademia', url: 'https://t.me/theoremacademia' },
  { key: 'tiktok', icon: Music2, label: 'TikTok', handle: 'Theorem Academia', url: 'https://tiktok.com/@TODO_HANDLE' },
];

export default function CommunityScreen() {
  const { colors, scheme } = useTheme();
  const { university: realUniversity } = useStudentProfile();
  const [university, setUniversity] = useState(realUniversity ?? MOCK_UNIVERSITIES[0]);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const modalBg = scheme === 'dark' ? '#1F231A' : '#fff';

  return (
    <View style={[styles.root, { backgroundColor: colors.offWhite }]}>
      <GlassBackground />
      <GlassTopBar title="Community" />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <GlassSurface borderRadius={20} gradientColors={['rgba(159,203,46,0.5)', 'rgba(62,90,23,0.35)']} style={{ marginBottom: 20 }}>
          <View style={styles.uniRow}>
            <View style={styles.uniIcon}>
              <Building2 size={18} color="#173404" strokeWidth={2} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.uniLabel}>Your university</Text>
              <Text style={styles.uniName}>{university}</Text>
            </View>
            <Pressable style={styles.changeBtn} onPress={() => setSwitcherOpen(true)}>
              <Text style={styles.changeBtnLabel}>Change</Text>
            </Pressable>
          </View>
        </GlassSurface>

        <Text style={[styles.sectionLabel, { color: colors.inkSoft }]}>JOIN OUR COMMUNITY</Text>
        <GlassSurface borderRadius={18} style={{ marginBottom: 10 }}>
          <View style={styles.joinRow}>
            <View style={[styles.joinIcon, { backgroundColor: 'rgba(110,154,44,0.28)' }]}>
              <MessageCircle size={19} color="#173404" strokeWidth={2} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.joinTitle, { color: colors.ink }]}>Official WhatsApp group</Text>
              <Text style={[styles.joinSub, { color: colors.inkSoft }]}>Connect with students in your university</Text>
            </View>
            <Pressable style={[styles.joinBtn, { backgroundColor: colors.lime }]} onPress={() => Linking.openURL('https://chat.whatsapp.com/TODO_GROUP_INVITE')}>
              <Text style={styles.joinBtnLabel}>Join</Text>
            </Pressable>
          </View>
        </GlassSurface>
        <GlassSurface borderRadius={18} style={{ marginBottom: 20 }}>
          <View style={styles.joinRow}>
            <View style={[styles.joinIcon, { backgroundColor: 'rgba(110,154,44,0.28)' }]}>
              <MessageCircle size={19} color="#173404" strokeWidth={2} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.joinTitle, { color: colors.ink }]}>Official WhatsApp channel</Text>
              <Text style={[styles.joinSub, { color: colors.inkSoft }]}>Get official updates and announcements</Text>
            </View>
            <Pressable style={[styles.followBtn, { backgroundColor: colors.glassFillStrong }]} onPress={() => Linking.openURL('https://whatsapp.com/channel/0029VbCtoHc1HspqMuBxcT1t')}>
              <Text style={[styles.followBtnLabel, { color: colors.ink }]}>Follow</Text>
            </Pressable>
          </View>
        </GlassSurface>

        <Text style={[styles.sectionLabel, { color: colors.inkSoft }]}>FOLLOW US ONLINE</Text>
        <View style={{ gap: 10 }}>
          {SOCIAL_LINKS.map((link) => {
            const Icon = link.icon;
            return (
              <GlassSurface key={link.key} borderRadius={18}>
                <Pressable style={styles.socialRow} onPress={() => Linking.openURL(link.url)}>
                  <Icon size={19} color={colors.ink} strokeWidth={2} />
                  <Text style={[styles.socialLabel, { color: colors.ink }]}>{link.label}</Text>
                  <Text style={[styles.socialHandle, { color: colors.inkSoft }]}>{link.handle}</Text>
                  <ChevronRight size={15} color={colors.inkSoft} strokeWidth={2} opacity={0.4} />
                </Pressable>
              </GlassSurface>
            );
          })}
        </View>
      </ScrollView>

      <StaticGlassTabBar active="profile" />

      <Modal visible={switcherOpen} transparent animationType="fade" onRequestClose={() => setSwitcherOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setSwitcherOpen(false)}>
          <View style={[styles.modalSheet, { backgroundColor: modalBg }]}>
            <Text style={[styles.modalTitle, { color: colors.ink }]}>Choose university</Text>
            {MOCK_UNIVERSITIES.map((u) => (
              <Pressable key={u} style={styles.modalRow} onPress={() => { setUniversity(u); setSwitcherOpen(false); }}>
                <Text style={[styles.modalRowLabel, { color: colors.ink }]}>{u}</Text>
                {u === university && <Check size={16} color={colors.forest1} strokeWidth={2.5} />}
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 130 },
  uniRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  uniIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: 'rgba(255,255,255,0.5)', alignItems: 'center', justifyContent: 'center' },
  uniLabel: { fontSize: 11, fontFamily: 'Manrope_600SemiBold', color: '#173404', opacity: 0.75 },
  uniName: { fontSize: 15, fontFamily: 'Manrope_800ExtraBold', color: '#0e1b03', marginTop: 1 },
  changeBtn: { backgroundColor: 'rgba(255,255,255,0.5)', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12 },
  changeBtnLabel: { fontSize: 12, fontFamily: 'Manrope_700Bold', color: '#173404' },
  sectionLabel: { fontSize: 12, fontFamily: 'Manrope_700Bold', opacity: 0.6, marginBottom: 10, marginHorizontal: 4, textTransform: 'uppercase', letterSpacing: 0.4 },
  joinRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  joinIcon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  joinTitle: { fontSize: 13.5, fontFamily: 'Manrope_800ExtraBold' },
  joinSub: { fontSize: 11, fontFamily: 'Manrope_600SemiBold', opacity: 0.6, marginTop: 1 },
  joinBtn: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 12 },
  joinBtnLabel: { fontSize: 12.5, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
  followBtn: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 12 },
  followBtnLabel: { fontSize: 12.5, fontFamily: 'Manrope_700Bold' },
  socialRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  socialLabel: { fontSize: 13.5, fontFamily: 'Manrope_800ExtraBold' },
  socialHandle: { flex: 1, fontSize: 12, fontFamily: 'Manrope_600SemiBold', opacity: 0.6, textAlign: 'right', marginRight: 8 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(18,20,15,0.4)', justifyContent: 'flex-end' },
  modalSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 40 },
  modalTitle: { fontSize: 15, fontFamily: 'Manrope_800ExtraBold', marginBottom: 12 },
  modalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14 },
  modalRowLabel: { fontSize: 14, fontFamily: 'Manrope_700Bold' },
});

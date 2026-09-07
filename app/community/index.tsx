import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, Linking, Modal } from 'react-native';
import { Camera, PlayCircle, AtSign, MessageCircle, Building2, ChevronRight, Music2, Check, Send } from 'lucide-react-native';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassSurface } from '../../components/ui/GlassSurface';
import { GlassTopBar } from '../../components/ui/GlassTopBar';
import { StaticGlassTabBar } from '../../components/ui/StaticGlassTabBar';
import { GlassColors } from '../../constants/glass-colors';
import { MOCK_UNIVERSITIES } from '../../data/mockUniversities';

/**
 * Matches 14 Community.
 *
 * Real values wired from your info: X, YouTube, WhatsApp channel,
 * Telegram. Still PLACEHOLDER (no value given yet): Instagram handle,
 * TikTok handle, WhatsApp GROUP invite link (only got a "channel"
 * link — flagged in chat), and the university list. Search this file
 * for "TODO" to find every remaining spot.
 *
 * lucide-react-native v1 removed ALL brand/logo icons (Instagram,
 * YouTube, Twitter/X, etc. — legal reasons, per their own migration
 * guide). Using generic outline icons as stand-ins: Camera for
 * Instagram, PlayCircle for YouTube, AtSign for X, Send for Telegram,
 * Music2 for TikTok. Swap for real brand SVGs via the asset-placeholder
 * system if you want actual logos instead.
 */
const SOCIAL_LINKS = [
  { key: 'instagram', icon: Camera, label: 'Instagram', handle: '@theorem_academia', url: 'https://instagram.com/TODO_HANDLE' },
  { key: 'x', icon: AtSign, label: 'X (Twitter)', handle: '@TheoremAcademia', url: 'https://x.com/TheoremAcademia' },
  { key: 'youtube', icon: PlayCircle, label: 'YouTube', handle: '@TheoremAcademia', url: 'https://www.youtube.com/@TheoremAcademia' },
  { key: 'telegram', icon: Send, label: 'Telegram', handle: 'theoremacademia', url: 'https://t.me/theoremacademia' },
  { key: 'tiktok', icon: Music2, label: 'TikTok', handle: 'Theorem Academia', url: 'https://tiktok.com/@TODO_HANDLE' },
];

// University list shared with app/combination/university.tsx (data/mockUniversities.ts)

export default function CommunityScreen() {
  const [university, setUniversity] = useState(MOCK_UNIVERSITIES[0]);
  const [switcherOpen, setSwitcherOpen] = useState(false);

  return (
    <View style={styles.root}>
      <GlassBackground />
      <GlassTopBar title="Community" />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <GlassSurface
          borderRadius={20}
          gradientColors={['rgba(159,203,46,0.5)', 'rgba(62,90,23,0.35)']}
          style={{ marginBottom: 20 }}
        >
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

        <Text style={styles.sectionLabel}>JOIN OUR COMMUNITY</Text>
        <GlassSurface borderRadius={18} style={{ marginBottom: 10 }}>
          <View style={styles.joinRow}>
            <View style={[styles.joinIcon, { backgroundColor: 'rgba(110,154,44,0.28)' }]}>
              <MessageCircle size={19} color="#173404" strokeWidth={2} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.joinTitle}>Official WhatsApp group</Text>
              <Text style={styles.joinSub}>Connect with students in your university</Text>
            </View>
            <Pressable
              style={styles.joinBtn}
              onPress={() => Linking.openURL('https://chat.whatsapp.com/TODO_GROUP_INVITE')}
            >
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
              <Text style={styles.joinTitle}>Official WhatsApp channel</Text>
              <Text style={styles.joinSub}>Get official updates and announcements</Text>
            </View>
            <Pressable
              style={styles.followBtn}
              onPress={() => Linking.openURL('https://whatsapp.com/channel/0029VbCtoHc1HspqMuBxcT1t')}
            >
              <Text style={styles.followBtnLabel}>Follow</Text>
            </Pressable>
          </View>
        </GlassSurface>

        <Text style={styles.sectionLabel}>FOLLOW US ONLINE</Text>
        <View style={{ gap: 10 }}>
          {SOCIAL_LINKS.map((link) => {
            const Icon = link.icon;
            return (
              <GlassSurface key={link.key} borderRadius={18}>
                <Pressable style={styles.socialRow} onPress={() => Linking.openURL(link.url)}>
                  <View style={styles.socialIcon}>
                    <Icon size={17} color={GlassColors.ink} strokeWidth={2} />
                  </View>
                  <Text style={styles.socialLabel}>{link.label}</Text>
                  <Text style={styles.socialHandle}>{link.handle}</Text>
                  <ChevronRight size={15} color={GlassColors.inkSoft} strokeWidth={2} opacity={0.4} />
                </Pressable>
              </GlassSurface>
            );
          })}
        </View>
      </ScrollView>

      <StaticGlassTabBar active="profile" />

      <Modal visible={switcherOpen} transparent animationType="fade" onRequestClose={() => setSwitcherOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setSwitcherOpen(false)}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Choose university</Text>
            {MOCK_UNIVERSITIES.map((u) => (
              <Pressable
                key={u}
                style={styles.modalRow}
                onPress={() => {
                  setUniversity(u);
                  setSwitcherOpen(false);
                }}
              >
                <Text style={styles.modalRowLabel}>{u}</Text>
                {u === university && <Check size={16} color={GlassColors.forest1} strokeWidth={2.5} />}
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: GlassColors.offWhite },
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 130 },

  uniRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  uniIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: 'rgba(255,255,255,0.5)', alignItems: 'center', justifyContent: 'center' },
  uniLabel: { fontSize: 11, fontFamily: 'Manrope_600SemiBold', color: '#173404', opacity: 0.75 },
  uniName: { fontSize: 15, fontFamily: 'Manrope_800ExtraBold', color: '#0e1b03', marginTop: 1 },
  changeBtn: { backgroundColor: 'rgba(255,255,255,0.5)', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12 },
  changeBtnLabel: { fontSize: 12, fontFamily: 'Manrope_700Bold', color: '#173404' },

  sectionLabel: { fontSize: 12, fontFamily: 'Manrope_700Bold', color: GlassColors.inkSoft, opacity: 0.6, marginBottom: 10, marginHorizontal: 4, textTransform: 'uppercase', letterSpacing: 0.4 },

  joinRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  joinIcon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  joinTitle: { fontSize: 13.5, fontFamily: 'Manrope_800ExtraBold', color: GlassColors.ink },
  joinSub: { fontSize: 11, fontFamily: 'Manrope_600SemiBold', color: GlassColors.inkSoft, opacity: 0.6, marginTop: 1 },
  joinBtn: { backgroundColor: GlassColors.lime, paddingHorizontal: 16, paddingVertical: 9, borderRadius: 12 },
  joinBtnLabel: { fontSize: 12.5, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
  followBtn: { backgroundColor: 'rgba(255,255,255,0.7)', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 12 },
  followBtnLabel: { fontSize: 12.5, fontFamily: 'Manrope_700Bold', color: GlassColors.ink },

  socialRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  socialIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.6)', alignItems: 'center', justifyContent: 'center' },
  socialLabel: { fontSize: 13.5, fontFamily: 'Manrope_800ExtraBold', color: GlassColors.ink },
  socialHandle: { flex: 1, fontSize: 12, fontFamily: 'Manrope_600SemiBold', color: GlassColors.inkSoft, opacity: 0.6, textAlign: 'right', marginRight: 8 },

  modalBackdrop: { flex: 1, backgroundColor: 'rgba(18,20,15,0.4)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 40 },
  modalTitle: { fontSize: 15, fontFamily: 'Manrope_800ExtraBold', color: GlassColors.ink, marginBottom: 12 },
  modalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14 },
  modalRowLabel: { fontSize: 14, fontFamily: 'Manrope_700Bold', color: GlassColors.ink },
});

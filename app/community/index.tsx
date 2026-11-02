import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, Linking } from 'react-native';
import { Camera, PlayCircle, AtSign, MessageCircle, Building2, ChevronRight, Music2, Send } from 'lucide-react-native';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassSurface } from '../../components/ui/GlassSurface';
import { GlassTopBar } from '../../components/ui/GlassTopBar';
import { StaticGlassTabBar } from '../../components/ui/StaticGlassTabBar';
import { useTheme } from '../../store/ThemeContext';
import { useStudentProfile } from '../../store/StudentProfileContext';

/**
 * Links come from real accounts only. X, YouTube and Telegram are the
 * client's confirmed accounts. Instagram, TikTok and the WhatsApp GROUP
 * invite were placeholders pointing at dead "TODO" URLs, so they now come
 * from environment variables (EXPO_PUBLIC_INSTAGRAM_URL,
 * EXPO_PUBLIC_TIKTOK_URL, EXPO_PUBLIC_WHATSAPP_GROUP_URL) and are HIDDEN
 * until set — see .env.example.
 *
 * lucide-react-native v1 removed brand/logo icons — generic stand-ins:
 * Camera (Instagram), PlayCircle (YouTube), AtSign (X), Send (Telegram),
 * Music2 (TikTok).
 */
const instagramUrl = process.env.EXPO_PUBLIC_INSTAGRAM_URL?.trim();
const tiktokUrl = process.env.EXPO_PUBLIC_TIKTOK_URL?.trim();
const whatsappGroupUrl = process.env.EXPO_PUBLIC_WHATSAPP_GROUP_URL?.trim();

const SOCIAL_LINKS = [
  ...(instagramUrl ? [{ key: 'instagram', icon: Camera, label: 'Instagram', handle: instagramUrl.replace(/^https?:\/\/(www\.)?instagram\.com\//, '@').replace(/\/$/, ''), url: instagramUrl }] : []),
  { key: 'x', icon: AtSign, label: 'X (Twitter)', handle: '@TheoremAcademia', url: 'https://x.com/TheoremAcademia' },
  { key: 'youtube', icon: PlayCircle, label: 'YouTube', handle: '@TheoremAcademia', url: 'https://www.youtube.com/@TheoremAcademia' },
  { key: 'telegram', icon: Send, label: 'Telegram', handle: 'theoremacademia', url: 'https://t.me/theoremacademia' },
  ...(tiktokUrl ? [{ key: 'tiktok', icon: Music2, label: 'TikTok', handle: 'TikTok', url: tiktokUrl }] : []),
];

export default function CommunityScreen() {
  const { colors } = useTheme();
  const { university: realUniversity } = useStudentProfile();
  // The university is part of the student's locked combination (changes go
  // through an admin-approved request on the Subject combination screen).
  const university = realUniversity ?? '—';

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
          </View>
        </GlassSurface>

        <Text style={[styles.sectionLabel, { color: colors.inkSoft }]}>JOIN OUR COMMUNITY</Text>
        {whatsappGroupUrl && (
        <GlassSurface borderRadius={18} style={{ marginBottom: 10 }}>
          <View style={styles.joinRow}>
            <View style={[styles.joinIcon, { backgroundColor: 'rgba(110,154,44,0.28)' }]}>
              <MessageCircle size={19} color="#173404" strokeWidth={2} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.joinTitle, { color: colors.ink }]}>Official WhatsApp group</Text>
              <Text style={[styles.joinSub, { color: colors.inkSoft }]}>Connect with students in your university</Text>
            </View>
            <Pressable style={[styles.joinBtn, { backgroundColor: colors.lime }]} onPress={() => Linking.openURL(whatsappGroupUrl!)}>
              <Text style={styles.joinBtnLabel}>Join</Text>
            </Pressable>
          </View>
        </GlassSurface>
        )}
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

    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 170 },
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

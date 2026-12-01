import React from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, Linking } from 'react-native';
import {
  Camera, PlayCircle, AtSign, MessageCircle, Building2, ChevronRight,
  Send, Users, Phone, Mail,
} from 'lucide-react-native';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassSurface } from '../../components/ui/GlassSurface';
import { GlassTopBar } from '../../components/ui/GlassTopBar';
import { StaticGlassTabBar } from '../../components/ui/StaticGlassTabBar';
import { useTheme } from '../../store/ThemeContext';
import { useStudentProfile } from '../../store/StudentProfileContext';

/**
 * All links are the client's confirmed accounts.
 * lucide-react-native v1 has no brand icons, so these are generic stand-ins:
 * Users (Facebook), Camera (Instagram), AtSign (X), PlayCircle (YouTube),
 * Send (Telegram), MessageCircle (WhatsApp).
 */
const SUPPORT_PHONE_DISPLAY = '0814 913 2093';
const SUPPORT_PHONE_TEL = 'tel:+2348149132093';
const SUPPORT_WHATSAPP = 'https://wa.me/2348149132093';
const SUPPORT_EMAIL = 'theoremacademia@gmail.com';

const JOIN_LINKS = [
  {
    key: 'whatsapp',
    icon: MessageCircle,
    title: 'Official WhatsApp community',
    sub: 'Get official updates and announcements',
    url: 'https://whatsapp.com/channel/0029VbCtoHc1HspqMuBxcT1t',
    cta: 'Join',
  },
  {
    key: 'telegram',
    icon: Send,
    title: 'Official Telegram community',
    sub: 'Chat with other students and the team',
    url: 'https://t.me/theoremacademia',
    cta: 'Join',
  },
];

const SOCIAL_LINKS = [
  { key: 'facebook', icon: Users, label: 'Facebook', handle: 'Theorem Academia', url: 'https://www.facebook.com/profile.php?id=61594375624723' },
  { key: 'instagram', icon: Camera, label: 'Instagram', handle: '@theoremacademia', url: 'https://www.instagram.com/theoremacademia' },
  { key: 'x', icon: AtSign, label: 'X (Twitter)', handle: '@TheoremAcademia', url: 'https://x.com/TheoremAcademia' },
  { key: 'youtube', icon: PlayCircle, label: 'YouTube', handle: '@TheoremAcademia', url: 'https://www.youtube.com/@TheoremAcademia' },
];

const SUPPORT_LINKS = [
  { key: 'call', icon: Phone, label: 'Call us', handle: SUPPORT_PHONE_DISPLAY, url: SUPPORT_PHONE_TEL },
  { key: 'whatsapp-support', icon: MessageCircle, label: 'WhatsApp us', handle: SUPPORT_PHONE_DISPLAY, url: SUPPORT_WHATSAPP },
  { key: 'email', icon: Mail, label: 'Email us', handle: SUPPORT_EMAIL, url: `mailto:${SUPPORT_EMAIL}` },
];

function LinkRow({ link, colors }: { link: { icon: any; label: string; handle: string; url: string }; colors: any }) {
  const Icon = link.icon;
  return (
    <GlassSurface borderRadius={18}>
      <Pressable style={styles.socialRow} onPress={() => Linking.openURL(link.url)}>
        <Icon size={19} color={colors.ink} strokeWidth={2} />
        <Text style={[styles.socialLabel, { color: colors.ink }]}>{link.label}</Text>
        <Text style={[styles.socialHandle, { color: colors.inkSoft }]} numberOfLines={1}>{link.handle}</Text>
        <ChevronRight size={15} color={colors.inkSoft} strokeWidth={2} opacity={0.4} />
      </Pressable>
    </GlassSurface>
  );
}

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
        <View style={{ gap: 10, marginBottom: 20 }}>
          {JOIN_LINKS.map((link) => {
            const Icon = link.icon;
            return (
              <GlassSurface key={link.key} borderRadius={18}>
                <View style={styles.joinRow}>
                  <View style={[styles.joinIcon, { backgroundColor: 'rgba(110,154,44,0.28)' }]}>
                    <Icon size={19} color="#173404" strokeWidth={2} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.joinTitle, { color: colors.ink }]}>{link.title}</Text>
                    <Text style={[styles.joinSub, { color: colors.inkSoft }]}>{link.sub}</Text>
                  </View>
                  <Pressable style={[styles.joinBtn, { backgroundColor: colors.lime }]} onPress={() => Linking.openURL(link.url)}>
                    <Text style={styles.joinBtnLabel}>{link.cta}</Text>
                  </Pressable>
                </View>
              </GlassSurface>
            );
          })}
        </View>

        <Text style={[styles.sectionLabel, { color: colors.inkSoft }]}>FOLLOW US ONLINE</Text>
        <View style={{ gap: 10, marginBottom: 20 }}>
          {SOCIAL_LINKS.map((link) => <LinkRow key={link.key} link={link} colors={colors} />)}
        </View>

        <Text style={[styles.sectionLabel, { color: colors.inkSoft }]}>CUSTOMER CARE</Text>
        <View style={{ gap: 10 }}>
          {SUPPORT_LINKS.map((link) => <LinkRow key={link.key} link={link} colors={colors} />)}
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
  sectionLabel: { fontSize: 12, fontFamily: 'Manrope_700Bold', opacity: 0.6, marginBottom: 10, marginHorizontal: 4, textTransform: 'uppercase', letterSpacing: 0.4 },
  joinRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  joinIcon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  joinTitle: { fontSize: 13.5, fontFamily: 'Manrope_800ExtraBold' },
  joinSub: { fontSize: 11, fontFamily: 'Manrope_600SemiBold', opacity: 0.6, marginTop: 1 },
  joinBtn: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 12 },
  joinBtnLabel: { fontSize: 12.5, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
  socialRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  socialLabel: { fontSize: 13.5, fontFamily: 'Manrope_800ExtraBold' },
  socialHandle: { flex: 1, fontSize: 12, fontFamily: 'Manrope_600SemiBold', opacity: 0.6, textAlign: 'right', marginRight: 8 },
});
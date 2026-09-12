import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Bell, Leaf, NotebookText, HelpCircle, FileText, ClipboardCheck, Crown, Sparkles, MessageCircle, Award, ChevronRight } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassSurface } from '../../components/ui/GlassSurface';
import { Avatar } from '../../components/ui/Avatar';
import { GlassColors, type GlassColorSet } from '../../constants/glass-colors';
import { usePremium } from '../../store/PremiumContext';
import { useAuth } from '../../store/AuthContext';
import { useStudentProfile } from '../../store/StudentProfileContext';
import { useNotifications } from '../../store/NotificationsContext';
import { useTheme } from '../../store/ThemeContext';
import { getSubjects } from '../../services/content';
import type { Subject } from '../../data/mockSubjects';

/**
 * Home has three real states, driven by real data — not three cosmetic
 * skins:
 *  - Empty: subjectIds.length === 0 — a genuinely new/incomplete profile
 *    (shouldn't normally happen since combination is mandatory before
 *    reaching the tabs, but it's a real, honest condition to check for
 *    rather than assuming it away).
 *  - Free / Premium: driven by the real `isPremium` flag.
 *
 * NOT included yet, on purpose: a study streak, a "continue learning"
 * progress percentage, and a weak-topic recommendation card. All three
 * existed as pure mock data before (see the old StreakContext, whose
 * initial values were literally hardcoded "12 days / 80%"), and there is
 * no real attempts/activity table yet to compute them from honestly.
 * Rather than keep fabricating those numbers, they're left out of this
 * pass — see chat for what a real version of each would need.
 *
 * Colors come from useTheme() throughout, so this screen follows the
 * user's Light/Dark/System preference (set on Profile) rather than a
 * fixed light palette.
 */
export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { isPremium, syncFromServer } = usePremium();
  const { email } = useAuth();
  const {
    loading: profileLoading,
    displayName,
    avatarUrl,
    setAvatarUrl,
    subjectIds,
    isPremium: isPremiumOnServer,
    university,
  } = useStudentProfile();
  const { unreadCount } = useNotifications();
  const [subjects, setSubjects] = useState<Subject[]>([]);

  useEffect(() => {
    getSubjects().then(setSubjects);
  }, []);

  useEffect(() => {
    if (!profileLoading) syncFromServer(isPremiumOnServer);
  }, [profileLoading, isPremiumOnServer, syncFromServer]);

  const resolvedName = displayName || (email ? email.split('@')[0] : null);
  const initials = (resolvedName ?? 'S').slice(0, 1).toUpperCase();
  const chosenSubjects = subjectIds.map((id) => subjects.find((s) => s.id === id)).filter((s): s is Subject => !!s);
  const primarySubject = chosenSubjects[0];
  const isEmpty = !profileLoading && subjectIds.length === 0;

  if (profileLoading) {
    return (
      <View style={[styles.root, { backgroundColor: colors.offWhite }]}>
        <GlassBackground />
        <View style={styles.centerFill}>
          <ActivityIndicator size="small" color={colors.forest1} />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.offWhite }]}>
      <GlassBackground />
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 8 }]} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable style={styles.identityRow} onPress={() => router.push('/(tabs)/profile')}>
            <Avatar avatarUrl={avatarUrl} initials={initials} size={44} onUploaded={setAvatarUrl} />
            <View>
              <Text style={[styles.greetingLabel, { color: colors.inkSoft }]}>{isEmpty ? 'Welcome to THEOREM' : 'Good to see you'}</Text>
              <View style={styles.greetingRow}>
                <Text style={[styles.greetingName, { color: colors.ink }]}>{resolvedName ?? 'Student'}</Text>
                {isPremium && !isEmpty && (
                  <View style={[styles.premiumPill, { backgroundColor: colors.lime }]}>
                    <Crown size={11} color="#173404" strokeWidth={2.5} />
                    <Text style={styles.premiumPillLabel}>Premium</Text>
                  </View>
                )}
              </View>
            </View>
          </Pressable>
          <GlassSurface borderRadius={16} style={styles.bellBtnSurface}>
            <Pressable style={styles.bellBtn} onPress={() => router.push('/notifications')}>
              <Bell size={19} color={colors.ink} strokeWidth={2} />
              {unreadCount > 0 && <View style={styles.bellDot} />}
            </Pressable>
          </GlassSurface>
        </View>

        {isEmpty ? (
          <EmptyStateBody university={university} router={router} colors={colors} />
        ) : (
          <>
            {primarySubject && (
              <>
                <View style={styles.sectionLabelRow}>
                  <Text style={[styles.sectionLabel, { color: colors.ink }]}>Your subjects</Text>
                  <Pressable onPress={() => router.push('/(tabs)/library')}>
                    <Text style={[styles.sectionLink, { color: colors.forest1 }]}>View all</Text>
                  </Pressable>
                </View>
                <GlassSurface tint="strong" borderRadius={24} style={styles.continueCard}>
                  <View style={styles.continueTop}>
                    <LinearGradient colors={[colors.lime, colors.forest2]} style={styles.subjectIcon}>
                      <Leaf size={20} color="#173404" strokeWidth={2} />
                    </LinearGradient>
                    <View>
                      <Text style={[styles.continueTitle, { color: colors.ink }]}>{primarySubject.name}</Text>
                      <Text style={[styles.continueSub, { color: colors.inkSoft }]}>
                        {chosenSubjects.length > 1
                          ? `+${chosenSubjects.length - 1} more subject${chosenSubjects.length > 2 ? 's' : ''}`
                          : 'Your JUPEB combination'}
                      </Text>
                    </View>
                  </View>
                  <Pressable style={[styles.continueBtn, { backgroundColor: colors.lime }]} onPress={() => router.push('/study-notes')}>
                    <Text style={styles.continueBtnLabel}>Start studying</Text>
                  </Pressable>
                </GlassSurface>
              </>
            )}

            <View style={styles.sectionLabelRow}>
              <Text style={[styles.sectionLabel, { color: colors.ink }]}>Quick access</Text>
              <Pressable onPress={() => router.push('/(tabs)/library')}>
                <Text style={[styles.sectionLink, { color: colors.forest1 }]}>View all</Text>
              </Pressable>
            </View>
            <View style={styles.quickGrid}>
              <QuickTile icon={NotebookText} label="Notes" onPress={() => router.push('/study-notes')} colors={colors} />
              <QuickTile icon={HelpCircle} label={'Practice\nquestions'} onPress={() => router.push('/practice-questions')} colors={colors} />
              <QuickTile icon={FileText} label={'Past\nquestions'} onPress={() => router.push('/past-questions')} colors={colors} />
              <QuickTile icon={ClipboardCheck} label={'CBT\npractice'} onPress={() => router.push('/(tabs)/cbt')} colors={colors} />
            </View>

            <CommunityTeaser onPress={() => router.push('/community')} colors={colors} />

            {isPremium ? (
              <GlassSurface borderRadius={24} tint="dark" gradientColors={['rgba(18,20,15,0.55)', 'rgba(43,46,35,0.4)']} style={{ marginBottom: 8 }}>
                <Pressable style={styles.perkCard} onPress={() => router.push('/cbt/exam-simulation')}>
                  <LinearGradient colors={[colors.lime, colors.forest2]} style={styles.perkIcon}>
                    <Award size={20} color="#173404" strokeWidth={2} />
                  </LinearGradient>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.perkTitle}>Try a full exam simulation</Text>
                    <Text style={styles.perkSub}>Included in your premium plan</Text>
                  </View>
                  <View style={styles.perkArrow}>
                    <ChevronRight size={15} color="#fff" strokeWidth={2} />
                  </View>
                </Pressable>
              </GlassSurface>
            ) : (
              <GlassSurface borderRadius={24} tint="dark" gradientColors={['rgba(18,20,15,0.55)', 'rgba(43,46,35,0.4)']} style={{ marginBottom: 8 }}>
                <View style={styles.premiumCard}>
                  <View style={styles.premiumTop}>
                    <LinearGradient colors={[colors.lime, colors.forest2]} style={styles.crownBadge}>
                      <Crown size={16} color="#173404" strokeWidth={2} />
                    </LinearGradient>
                    <Text style={styles.premiumTitle}>Upgrade to Premium</Text>
                  </View>
                  <Text style={styles.premiumSub}>Unlock premium notes, question banks, past questions and CBT resources.</Text>
                  <Pressable style={[styles.premiumBtn, { backgroundColor: colors.lime }]} onPress={() => router.push('/premium/upgrade')}>
                    <Text style={styles.premiumBtnLabel}>Upgrade now</Text>
                  </Pressable>
                </View>
              </GlassSurface>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function EmptyStateBody({
  university,
  router,
  colors,
}: {
  university: string | null;
  router: ReturnType<typeof useRouter>;
  colors: GlassColorSet;
}) {
  return (
    <>
      <GlassSurface borderRadius={26} gradientColors={['rgba(159,203,46,0.55)', 'rgba(62,90,23,0.45)']} style={{ marginBottom: 18 }}>
        <View style={{ padding: 20 }}>
          <View style={styles.welcomeIcon}>
            <Sparkles size={21} color="#173404" strokeWidth={2} />
          </View>
          <Text style={styles.welcomeTitle}>Let's set up your JUPEB prep</Text>
          <Text style={styles.welcomeSub}>
            {university ? `Pick your subjects to get started at ${university}.` : 'Pick your subjects to get your personalized feed started.'}
          </Text>
        </View>
      </GlassSurface>

      <Pressable style={[styles.startBtn, { backgroundColor: colors.lime }]} onPress={() => router.push('/combination/track')}>
        <Text style={styles.startBtnLabel}>Choose your subjects</Text>
      </Pressable>

      <CommunityTeaser onPress={() => router.push('/community')} colors={colors} />
    </>
  );
}

function CommunityTeaser({ onPress, colors }: { onPress: () => void; colors: GlassColorSet }) {
  return (
    <Pressable onPress={onPress}>
      <GlassSurface borderRadius={20} style={{ marginBottom: 20 }}>
        <View style={styles.communityRow}>
          <View style={styles.communityIcon}>
            <MessageCircle size={19} color="#1FA855" strokeWidth={2} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.communityTitle, { color: colors.ink }]}>Join the community</Text>
            <Text style={[styles.communitySub, { color: colors.inkSoft }]}>Connect with other JUPEB students</Text>
          </View>
          <View style={styles.communityBtn}>
            <Text style={[styles.communityBtnLabel, { color: colors.ink }]}>Join</Text>
          </View>
        </View>
      </GlassSurface>
    </Pressable>
  );
}

function QuickTile({ icon: Icon, label, onPress, colors }: { icon: any; label: string; onPress: () => void; colors: GlassColorSet }) {
  return (
    <Pressable onPress={onPress} style={styles.quickTileWrap}>
      <GlassSurface borderRadius={20} style={styles.quickTile}>
        <View style={styles.quickIconWrap}>
          <Icon size={17} color={colors.forest1} strokeWidth={2} />
        </View>
        <Text style={[styles.quickLabel, { color: colors.ink }]}>{label}</Text>
      </GlassSurface>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  centerFill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 20, paddingBottom: 130 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, marginBottom: 8 },
  identityRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  greetingLabel: { fontSize: 12.5, fontFamily: 'Manrope_600SemiBold', opacity: 0.65 },
  greetingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 1 },
  greetingName: { fontSize: 21, fontFamily: 'Manrope_800ExtraBold' },
  premiumPill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 10 },
  premiumPillLabel: { fontSize: 10, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
  bellBtnSurface: { width: 42, height: 42 },
  bellBtn: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  bellDot: { position: 'absolute', top: 9, right: 10, width: 7, height: 7, borderRadius: 4, backgroundColor: '#E24B4A', borderWidth: 1.5, borderColor: '#fff' },
  welcomeIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.5)', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  welcomeTitle: { fontSize: 17, fontFamily: 'Manrope_800ExtraBold', color: '#0e1b03', marginBottom: 4 },
  welcomeSub: { fontSize: 12.5, fontFamily: 'Manrope_600SemiBold', color: '#173404', opacity: 0.75, lineHeight: 18 },
  startBtn: { width: '100%', paddingVertical: 15, borderRadius: 18, alignItems: 'center', marginBottom: 20 },
  startBtnLabel: { fontSize: 14, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
  sectionLabelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginHorizontal: 4, marginBottom: 10, marginTop: 4 },
  sectionLabel: { fontSize: 13, fontFamily: 'Manrope_700Bold' },
  sectionLink: { fontSize: 11.5, fontFamily: 'Manrope_600SemiBold', opacity: 0.8 },
  continueCard: { padding: 18, marginBottom: 20 },
  continueTop: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  subjectIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  continueTitle: { fontSize: 15, fontFamily: 'Manrope_800ExtraBold' },
  continueSub: { fontSize: 12, fontFamily: 'Manrope_600SemiBold', opacity: 0.7, marginTop: 1 },
  continueBtn: { width: '100%', paddingVertical: 12, borderRadius: 16, alignItems: 'center' },
  continueBtnLabel: { fontSize: 14, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20, justifyContent: 'space-between' },
  quickTileWrap: { width: '23%' },
  quickTile: { paddingVertical: 14, paddingHorizontal: 4, alignItems: 'center' },
  quickIconWrap: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.55)', marginBottom: 8 },
  quickLabel: { fontSize: 10.5, fontFamily: 'Manrope_700Bold', textAlign: 'center', lineHeight: 13 },
  communityRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  communityIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: 'rgba(37,211,102,0.2)', alignItems: 'center', justifyContent: 'center' },
  communityTitle: { fontSize: 13, fontFamily: 'Manrope_800ExtraBold' },
  communitySub: { fontSize: 11, fontFamily: 'Manrope_600SemiBold', opacity: 0.6, marginTop: 1 },
  communityBtn: { backgroundColor: 'rgba(255,255,255,0.6)', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 12 },
  communityBtnLabel: { fontSize: 11, fontFamily: 'Manrope_800ExtraBold' },
  premiumCard: { padding: 18 },
  premiumTop: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 },
  crownBadge: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  premiumTitle: { fontSize: 15, fontFamily: 'Manrope_800ExtraBold', color: '#fff' },
  premiumSub: { fontSize: 12, fontFamily: 'Manrope_600SemiBold', color: 'rgba(255,255,255,0.7)', marginBottom: 14 },
  premiumBtn: { paddingVertical: 10, paddingHorizontal: 18, borderRadius: 14, alignSelf: 'flex-start' },
  premiumBtnLabel: { fontSize: 13, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
  perkCard: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18 },
  perkIcon: { width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  perkTitle: { fontSize: 14, fontFamily: 'Manrope_800ExtraBold', color: '#fff' },
  perkSub: { fontSize: 11, fontFamily: 'Manrope_600SemiBold', color: 'rgba(255,255,255,0.6)', marginTop: 2 },
  perkArrow: { width: 32, height: 32, borderRadius: 11, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
});

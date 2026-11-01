import React from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Search, Bell, GraduationCap, ChevronRight, NotebookText, HelpCircle, FileText, ListTree, Bookmark, Calculator } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassSurface } from '../../components/ui/GlassSurface';
import { LibraryTints } from '../../constants/glass-colors';
import { useCalculator } from '../../store/CalculatorContext';
import { useNotifications } from '../../store/NotificationsContext';
import { useTheme } from '../../store/ThemeContext';

type Row = { key: string; icon: any; tint: keyof typeof LibraryTints; title: string; subtitle: string; onPress: () => void };

export default function LibraryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { unreadCount } = useNotifications();
  const { open: openCalculator } = useCalculator();

  const rows: Row[] = [
    { key: 'notes', icon: NotebookText, tint: 'notes', title: 'Study notes', subtitle: 'Structured notes across all topics and courses', onPress: () => router.push('/study-notes') },
    { key: 'practice-questions', icon: HelpCircle, tint: 'practiceQuestions', title: 'Practice questions', subtitle: '100+ practice questions per topic', onPress: () => router.push('/practice-questions') },
    { key: 'past-questions', icon: FileText, tint: 'pastQuestions', title: 'Past questions', subtitle: 'Solved questions arranged by year', onPress: () => router.push('/past-questions') },
    { key: 'course-outline', icon: ListTree, tint: 'courseOutline', title: 'Course outline', subtitle: 'View complete syllabus for every subject', onPress: () => router.push('/course-outline') },
    { key: 'calculator', icon: Calculator, tint: 'courseOutline', title: 'Calculator', subtitle: 'Quick calculations while you study', onPress: openCalculator },
    { key: 'bookmarks', icon: Bookmark, tint: 'bookmarks', title: 'Bookmarks', subtitle: 'Your saved notes and important topics', onPress: () => router.push('/bookmarks') },
  ];

  return (
    <View style={[styles.root, { backgroundColor: colors.offWhite }]}>
      <GlassBackground />
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 8 }]} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={[styles.h1, { color: colors.ink }]}>Library</Text>
          <View style={styles.headerActions}>
            <GlassSurface borderRadius={16} style={styles.iconBtnSurface}>
              <Pressable style={styles.iconBtn}>
                <Search size={18} color={colors.ink} strokeWidth={2} />
              </Pressable>
            </GlassSurface>
            <GlassSurface borderRadius={16} style={styles.iconBtnSurface}>
              <Pressable style={styles.iconBtn} onPress={() => router.push('/notifications')}>
                <Bell size={18} color={colors.ink} strokeWidth={2} />
                {unreadCount > 0 && <View style={styles.bellDot} />}
              </Pressable>
            </GlassSurface>
          </View>
        </View>

        <GlassSurface borderRadius={26} gradientColors={['rgba(62,90,23,0.55)', 'rgba(159,203,46,0.4)']} style={{ marginBottom: 22 }}>
          <View style={styles.heroCard}>
            <Text style={styles.heroEyebrow}>Learn · Practice · Excel</Text>
            <Text style={styles.heroTitle}>Everything you need to ace JUPEB</Text>
            <View style={styles.heroIcon}>
              <GraduationCap size={26} color="#173404" strokeWidth={2} />
            </View>
          </View>
        </GlassSurface>

        <View style={styles.libList}>
          {rows.map((row) => {
            const tint = LibraryTints[row.tint];
            const Icon = row.icon;
            return (
              <GlassSurface key={row.key} borderRadius={20}>
                <Pressable style={styles.libRow} onPress={row.onPress}>
                  <View style={[styles.libIcon, { backgroundColor: tint.bg }]}>
                    <Icon size={19} color={tint.fg} strokeWidth={2} />
                  </View>
                  <View style={styles.libText}>
                    <Text style={[styles.libTitle, { color: colors.ink }]}>{row.title}</Text>
                    <Text style={[styles.libSub, { color: colors.inkSoft }]}>{row.subtitle}</Text>
                  </View>
                  <ChevronRight size={17} color={colors.inkSoft} strokeWidth={2} opacity={0.4} />
                </Pressable>
              </GlassSurface>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 130 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, marginBottom: 6 },
  h1: { fontSize: 24, fontFamily: 'Manrope_800ExtraBold' },
  headerActions: { flexDirection: 'row', gap: 10 },
  iconBtnSurface: { width: 42, height: 42 },
  iconBtn: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  bellDot: { position: 'absolute', top: 9, right: 10, width: 7, height: 7, borderRadius: 4, backgroundColor: '#E24B4A', borderWidth: 1.5, borderColor: '#fff' },
  heroCard: { padding: 22, minHeight: 110 },
  heroEyebrow: { fontSize: 11, fontFamily: 'Manrope_800ExtraBold', color: '#173404', backgroundColor: 'rgba(255,255,255,0.55)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, alignSelf: 'flex-start', marginBottom: 12, overflow: 'hidden' },
  heroTitle: { fontSize: 17, fontFamily: 'Manrope_800ExtraBold', color: '#0e1b03', lineHeight: 23, maxWidth: 220 },
  heroIcon: { position: 'absolute', right: 16, bottom: 14, width: 54, height: 54, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.45)', alignItems: 'center', justifyContent: 'center' },
  libList: { gap: 12 },
  libRow: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14 },
  libIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  libText: { flex: 1 },
  libTitle: { fontSize: 14.5, fontFamily: 'Manrope_800ExtraBold' },
  libSub: { fontSize: 11.5, fontFamily: 'Manrope_600SemiBold', opacity: 0.65, marginTop: 1 },
});

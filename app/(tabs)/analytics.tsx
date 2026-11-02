import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Calendar, ClipboardCheck, HelpCircle, Trophy, Hourglass, TrendingUp, TrendingDown, BarChart3, Lightbulb, Bell } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassSurface } from '../../components/ui/GlassSurface';
import { type GlassColorSet } from '../../constants/glass-colors';
import { useTheme } from '../../store/ThemeContext';
import { getAnalytics, type Analytics } from '../../services/exams';
import { useCbtHistory } from '../../store/CbtHistoryContext';
import { useAsync } from '../../hooks/useAsync';
import { ErrorState, LoadingState } from '../../components/ui/AsyncState';

type Tab = 'overview' | 'subjects' | 'progress';

type SubjectStat = Analytics['bySubject'][number];

export default function AnalyticsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [tab, setTab] = useState<Tab>('overview');
  const { entries, refresh: refreshHistory } = useCbtHistory();

  // REAL numbers, computed by the CMS from every submitted attempt
  // (GET /api/mobile/analytics). They used to be hard-coded sample values.
  const { data, loading, error, reload } = useAsync<Analytics>(() => getAnalytics(), []);

  // Reload both whenever the screen regains focus so a just-finished exam shows up.
  useFocusEffect(
    React.useCallback(() => {
      reload();
      refreshHistory();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
  );

  const overall = data?.overall;
  const bySubject = [...(data?.bySubject ?? [])].sort((a, b) => b.accuracy - a.accuracy);
  const strongest = bySubject[0];
  const weakest = bySubject.length > 1 ? bySubject[bySubject.length - 1] : undefined;
  const highestScore = entries.length > 0 ? Math.max(...entries.map((e) => e.scorePercent)) : 0;
  const avgCompletionMinutes =
    entries.length > 0 ? Math.round(entries.reduce((sum, e) => sum + e.timeUsedSeconds, 0) / entries.length / 60) : 0;

  // Progress tab — real data once enough attempts exist (confirmed
  // recommendation), honest empty state otherwise.
  const chronological = [...entries].reverse();
  const avgScore = entries.length > 0 ? Math.round(entries.reduce((sum, e) => sum + e.scorePercent, 0) / entries.length) : 0;
  const bestScore = entries.length > 0 ? Math.max(...entries.map((e) => e.scorePercent)) : 0;

  return (
    <View style={[styles.root, { backgroundColor: colors.offWhite }]}>
      <GlassBackground />
      <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
        <Text style={[styles.h1, { color: colors.ink }]}>Analytics</Text>
        <GlassSurface borderRadius={14} style={styles.headerBtnSurface}>
          <Pressable style={styles.headerBtn} onPress={() => router.push('/notifications')}>
            <Bell size={17} color={colors.ink} strokeWidth={2} />
          </Pressable>
        </GlassSurface>
      </View>

      <GlassSurface borderRadius={16} style={styles.tabsSurface}>
        <View style={styles.tabsRow}>
          {(['overview', 'subjects', 'progress'] as Tab[]).map((t) => (
            <Pressable key={t} style={[styles.tabItem, tab === t && { backgroundColor: colors.lime }]} onPress={() => setTab(t)}>
              <Text style={[styles.tabLabel, { color: colors.inkSoft }, tab === t && styles.tabLabelActive]}>
                {t === 'overview' ? 'Overview' : t === 'subjects' ? 'Subjects' : 'Progress'}
              </Text>
            </Pressable>
          ))}
        </View>
      </GlassSurface>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {loading && !data ? (
          <LoadingState />
        ) : error && !data ? (
          <ErrorState message={error} onRetry={reload} />
        ) : !overall || overall.totalAttempts === 0 ? (
          <View style={styles.comingSoon}>
            <Text style={[styles.comingSoonText, { color: colors.inkSoft }]}>
              Finish a CBT session and your analytics will appear here.
            </Text>
          </View>
        ) : null}

        {tab === 'overview' && overall && overall.totalAttempts > 0 && (
          <>
            <GlassSurface borderRadius={20} gradientColors={['rgba(159,203,46,0.5)', 'rgba(62,90,23,0.35)']} style={{ marginBottom: 12 }}>
              <View style={styles.accuracyCard}>
                <View>
                  <Text style={styles.accuracyLabel}>Overall accuracy</Text>
                  <Text style={styles.accuracyValue}>{overall.accuracy}%</Text>
                  <Text style={styles.accuracySub}>Across {overall.totalAttempts} attempt{overall.totalAttempts === 1 ? '' : 's'}</Text>
                </View>
                <BarChart3 size={30} color="#173404" strokeWidth={2} opacity={0.5} />
              </View>
            </GlassSurface>

            <View style={styles.statGrid}>
              <StatCard icon={ClipboardCheck} value={overall.totalAttempts} label="Total attempts" colors={colors} />
              <StatCard icon={HelpCircle} value={overall.totalQuestionsAnswered} label="Questions answered" colors={colors} />
              <StatCard icon={Trophy} value={`${highestScore}%`} label="Highest score" colors={colors} />
              <StatCard icon={Hourglass} value={`${avgCompletionMinutes}m`} label="Avg completion time" colors={colors} />
            </View>

            {strongest && (
              <>
                <Text style={[styles.sectionLabel, { color: colors.ink }]}>Highlights</Text>
                <GlassSurface borderRadius={16} style={{ marginBottom: 10 }}>
                  <View style={styles.highlightRow}>
                    <View style={[styles.highlightIcon, { backgroundColor: 'rgba(110,154,44,0.28)' }]}>
                      <TrendingUp size={16} color="#173404" strokeWidth={2} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.highlightTitle, { color: colors.ink }]}>Strongest subject</Text>
                      <Text style={[styles.highlightSub, { color: colors.inkSoft }]}>{strongest.subjectName}</Text>
                    </View>
                    <Text style={[styles.highlightValue, { color: colors.forest1 }]}>{strongest.accuracy}%</Text>
                  </View>
                </GlassSurface>
                {weakest && (
                  <GlassSurface borderRadius={16}>
                    <View style={styles.highlightRow}>
                      <View style={[styles.highlightIcon, { backgroundColor: 'rgba(226,75,74,0.18)' }]}>
                        <TrendingDown size={16} color="#a32d2d" strokeWidth={2} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.highlightTitle, { color: colors.ink }]}>Weakest subject</Text>
                        <Text style={[styles.highlightSub, { color: colors.inkSoft }]}>{weakest.subjectName}</Text>
                      </View>
                      <Text style={[styles.highlightValue, { color: '#E24B4A' }]}>{weakest.accuracy}%</Text>
                    </View>
                  </GlassSurface>
                )}
              </>
            )}
          </>
        )}

        {tab === 'subjects' && overall && overall.totalAttempts > 0 && (
          <>
            <View style={styles.insightCard}>
              <Lightbulb size={16} color="#B8860B" strokeWidth={2} style={{ marginTop: 1 }} />
              <Text style={[styles.insightText, { color: colors.ink }]}>
                Accuracy by subject, from every question you have answered in single-subject exams. Topic-level breakdowns aren&apos;t tracked yet.
              </Text>
            </View>

            {bySubject.length === 0 ? (
              <View style={styles.comingSoon}>
                <Text style={[styles.comingSoonText, { color: colors.inkSoft }]}>Take a single-subject CBT to see per-subject accuracy.</Text>
              </View>
            ) : (
              <View style={{ gap: 8 }}>
                {bySubject.map((subject) => (
                  <SubjectRow
                    key={subject.subjectId}
                    subject={subject}
                    color={subject.accuracy >= 50 ? colors.forest1 : '#E24B4A'}
                    colors={colors}
                  />
                ))}
              </View>
            )}
          </>
        )}

        {tab === 'progress' && (
          <>
            {entries.length === 0 && !loading ? (
              <View style={styles.comingSoon}>
                <Text style={[styles.comingSoonText, { color: colors.inkSoft }]}>Complete a few CBT sessions to see your trend here.</Text>
              </View>
            ) : (
              <>
                <View style={styles.statsRow}>
                  <StatCard icon={ClipboardCheck} value={entries.length} label="Attempts recorded" colors={colors} />
                  <StatCard icon={TrendingUp} value={`${avgScore}%`} label="Average score" colors={colors} />
                  <StatCard icon={Trophy} value={`${bestScore}%`} label="Best score" colors={colors} />
                </View>

                <Text style={[styles.sectionLabel, { color: colors.ink }]}>Score trend</Text>
                <GlassSurface borderRadius={18} style={{ marginBottom: 18 }}>
                  <View style={styles.chartRow}>
                    {chronological.map((entry) => (
                      <View key={entry.id} style={styles.chartBarWrap}>
                        <View style={[styles.chartBar, { height: Math.max(6, entry.scorePercent * 0.8), backgroundColor: colors.lime }]} />
                        <Text style={[styles.chartBarLabel, { color: colors.inkSoft }]}>{entry.scorePercent}%</Text>
                      </View>
                    ))}
                  </View>
                </GlassSurface>

                <Text style={[styles.sectionLabel, { color: colors.ink }]}>Recent attempts</Text>
                <View style={{ gap: 8 }}>
                  {chronological.slice(-5).reverse().map((entry) => (
                    <GlassSurface key={entry.id} borderRadius={16}>
                      <View style={styles.recentRow}>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.recentSubjects, { color: colors.ink }]}>{entry.subjectNames.join(', ')}</Text>
                          <Text style={[styles.recentMeta, { color: colors.inkSoft }]}>{entry.mode === 'exam' ? 'Exam Simulation' : 'Practice CBT'} · {new Date(entry.completedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</Text>
                        </View>
                        <Text style={[styles.recentScore, { color: colors.forest1 }]}>{entry.scorePercent}%</Text>
                      </View>
                    </GlassSurface>
                  ))}
                </View>
              </>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function StatCard({ icon: Icon, value, label, colors }: { icon: any; value: string | number; label: string; colors: GlassColorSet }) {
  return (
    <GlassSurface borderRadius={18} style={styles.statCard}>
      <View style={styles.statIcon}>
        <Icon size={16} color={colors.forest1} strokeWidth={2} />
      </View>
      <Text style={[styles.statValue, { color: colors.ink }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: colors.inkSoft }]}>{label}</Text>
    </GlassSurface>
  );
}

function SubjectRow({ subject, color, colors }: { subject: SubjectStat; color: string; colors: GlassColorSet }) {
  return (
    <GlassSurface borderRadius={16}>
      <View style={styles.topicRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.topicName, { color: colors.ink }]}>{subject.subjectName}</Text>
          <Text style={[styles.topicSubject, { color: colors.inkSoft }]}>
            {subject.correct} of {subject.questionsAnswered} correct
          </Text>
        </View>
        <View style={styles.topicBarTrack}>
          <View style={[styles.topicBarFill, { width: `${subject.accuracy}%`, backgroundColor: color }]} />
        </View>
        <Text style={[styles.topicValue, { color }]}>{subject.accuracy}%</Text>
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
  tabsSurface: { marginHorizontal: 20, marginBottom: 14 },
  tabsRow: { flexDirection: 'row', padding: 4 },
  tabItem: { flex: 1, alignItems: 'center', paddingVertical: 11, borderRadius: 12 },
  tabLabel: { fontSize: 13, fontFamily: 'Manrope_700Bold', opacity: 0.6 },
  tabLabelActive: { color: '#173404', opacity: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 170 },
  accuracyCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 18 },
  accuracyLabel: { fontSize: 12, fontFamily: 'Manrope_600SemiBold', color: '#173404', opacity: 0.75, marginBottom: 4 },
  accuracyValue: { fontSize: 26, fontFamily: 'Manrope_800ExtraBold', color: '#0e1b03' },
  accuracySub: { fontSize: 11.5, fontFamily: 'Manrope_600SemiBold', color: '#173404', opacity: 0.65, marginTop: 2 },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  statCard: { width: '47%', padding: 14 },
  statIcon: { width: 30, height: 30, borderRadius: 10, backgroundColor: 'rgba(159,203,46,0.3)', alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  statValue: { fontSize: 20, fontFamily: 'Manrope_800ExtraBold' },
  statLabel: { fontSize: 11, fontFamily: 'Manrope_600SemiBold', opacity: 0.6, marginTop: 2 },
  sectionLabel: { fontSize: 13, fontFamily: 'Manrope_700Bold', marginBottom: 10, marginHorizontal: 2 },
  highlightRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 15 },
  highlightIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  highlightTitle: { fontSize: 13, fontFamily: 'Manrope_800ExtraBold' },
  highlightSub: { fontSize: 11.5, fontFamily: 'Manrope_600SemiBold', opacity: 0.6, marginTop: 1 },
  highlightValue: { fontSize: 15, fontFamily: 'Manrope_800ExtraBold' },
  filterChip: { paddingHorizontal: 16, paddingVertical: 10 },
  filterChipLabel: { fontSize: 12.5, fontFamily: 'Manrope_700Bold', opacity: 0.65 },
  filterChipActive: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 14, marginRight: 8 },
  filterChipActiveLabel: { fontSize: 12.5, fontFamily: 'Manrope_700Bold', color: '#173404' },
  insightCard: { flexDirection: 'row', gap: 10, backgroundColor: 'rgba(227,178,60,0.18)', borderRadius: 16, padding: 14, marginBottom: 18, borderWidth: 1, borderColor: 'rgba(227,178,60,0.3)' },
  insightText: { flex: 1, fontSize: 12, fontFamily: 'Manrope_600SemiBold', lineHeight: 17 },
  insightBold: { fontFamily: 'Manrope_800ExtraBold' },
  topicRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14 },
  topicName: { fontSize: 13.5, fontFamily: 'Manrope_800ExtraBold' },
  topicSubject: { fontSize: 11, fontFamily: 'Manrope_600SemiBold', opacity: 0.55, marginTop: 1 },
  topicBarTrack: { width: 50, height: 5, borderRadius: 3, backgroundColor: 'rgba(43,46,35,0.1)', overflow: 'hidden' },
  topicBarFill: { height: '100%', borderRadius: 3 },
  topicValue: { fontSize: 13, fontFamily: 'Manrope_800ExtraBold', width: 38, textAlign: 'right' },
  comingSoon: { alignItems: 'center', paddingVertical: 60 },
  comingSoonText: { fontSize: 13, fontFamily: 'Manrope_600SemiBold', opacity: 0.6, textAlign: 'center', paddingHorizontal: 20 },
  chartRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', padding: 18, height: 120 },
  chartBarWrap: { alignItems: 'center', gap: 6 },
  chartBar: { width: 18, borderRadius: 6 },
  chartBarLabel: { fontSize: 9.5, fontFamily: 'Manrope_700Bold', opacity: 0.6 },
  recentRow: { flexDirection: 'row', alignItems: 'center', padding: 14 },
  recentSubjects: { fontSize: 13, fontFamily: 'Manrope_800ExtraBold' },
  recentMeta: { fontSize: 11, fontFamily: 'Manrope_600SemiBold', opacity: 0.6, marginTop: 1 },
  recentScore: { fontSize: 15, fontFamily: 'Manrope_800ExtraBold' },
});

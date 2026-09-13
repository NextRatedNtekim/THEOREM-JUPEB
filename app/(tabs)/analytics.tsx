import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Calendar, ClipboardCheck, HelpCircle, Trophy, Hourglass, TrendingUp, TrendingDown, BarChart3, Lightbulb, Bell } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassSurface } from '../../components/ui/GlassSurface';
import { type GlassColorSet } from '../../constants/glass-colors';
import { useTheme } from '../../store/ThemeContext';
import { getSubjects } from '../../services/content';
import { MOCK_OVERVIEW, MOCK_WEAKEST_TOPICS, MOCK_STRONGEST_TOPICS, MOCK_INSIGHT, TOPIC_NAME_TO_ID, type TopicStat } from '../../data/mockAnalytics';
import { useCbtHistory } from '../../store/CbtHistoryContext';
import type { Subject } from '../../data/mockSubjects';

type Tab = 'overview' | 'topics' | 'progress';

export default function AnalyticsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [tab, setTab] = useState<Tab>('overview');
  const [subjectFilter, setSubjectFilter] = useState('All subjects');
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const { entries } = useCbtHistory();

  React.useEffect(() => {
    getSubjects().then(setSubjects);
  }, []);

  const filterOptions = ['All subjects', ...subjects.map((s) => s.name)];
  const matchesFilter = (topic: TopicStat) => subjectFilter === 'All subjects' || topic.subject === subjectFilter;

  const goToTopic = (name: string) => {
    const topicId = TOPIC_NAME_TO_ID[name];
    if (topicId) router.push(`/study-notes/${topicId}`);
  };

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
          {(['overview', 'topics', 'progress'] as Tab[]).map((t) => (
            <Pressable key={t} style={[styles.tabItem, tab === t && { backgroundColor: colors.lime }]} onPress={() => setTab(t)}>
              <Text style={[styles.tabLabel, { color: colors.inkSoft }, tab === t && styles.tabLabelActive]}>
                {t === 'overview' ? 'Overview' : t === 'topics' ? 'Topics' : 'Progress'}
              </Text>
            </Pressable>
          ))}
        </View>
      </GlassSurface>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {tab === 'overview' && (
          <>
            <GlassSurface borderRadius={20} gradientColors={['rgba(159,203,46,0.5)', 'rgba(62,90,23,0.35)']} style={{ marginBottom: 12 }}>
              <View style={styles.accuracyCard}>
                <View>
                  <Text style={styles.accuracyLabel}>Overall accuracy</Text>
                  <Text style={styles.accuracyValue}>{MOCK_OVERVIEW.overallAccuracy}%</Text>
                  <Text style={styles.accuracySub}>Avg score across {MOCK_OVERVIEW.totalAttempts} attempts</Text>
                </View>
                <BarChart3 size={30} color="#173404" strokeWidth={2} opacity={0.5} />
              </View>
            </GlassSurface>

            <View style={styles.statGrid}>
              <StatCard icon={ClipboardCheck} value={MOCK_OVERVIEW.totalAttempts} label="Total attempts" colors={colors} />
              <StatCard icon={HelpCircle} value={MOCK_OVERVIEW.questionsAnswered} label="Questions answered" colors={colors} />
              <StatCard icon={Trophy} value={`${MOCK_OVERVIEW.highestScore}%`} label="Highest score" colors={colors} />
              <StatCard icon={Hourglass} value={`${MOCK_OVERVIEW.avgCompletionMinutes}m`} label="Avg completion time" colors={colors} />
            </View>

            <Text style={[styles.sectionLabel, { color: colors.ink }]}>Highlights</Text>
            <GlassSurface borderRadius={16} style={{ marginBottom: 10 }}>
              <View style={styles.highlightRow}>
                <View style={[styles.highlightIcon, { backgroundColor: 'rgba(110,154,44,0.28)' }]}>
                  <TrendingUp size={16} color="#173404" strokeWidth={2} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.highlightTitle, { color: colors.ink }]}>Strongest subject</Text>
                  <Text style={[styles.highlightSub, { color: colors.inkSoft }]}>{MOCK_OVERVIEW.strongestSubject.name}</Text>
                </View>
                <Text style={[styles.highlightValue, { color: colors.forest1 }]}>{MOCK_OVERVIEW.strongestSubject.value}%</Text>
              </View>
            </GlassSurface>
            <GlassSurface borderRadius={16}>
              <View style={styles.highlightRow}>
                <View style={[styles.highlightIcon, { backgroundColor: 'rgba(226,75,74,0.18)' }]}>
                  <TrendingDown size={16} color="#a32d2d" strokeWidth={2} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.highlightTitle, { color: colors.ink }]}>Weakest subject</Text>
                  <Text style={[styles.highlightSub, { color: colors.inkSoft }]}>{MOCK_OVERVIEW.weakestSubject.name}</Text>
                </View>
                <Text style={[styles.highlightValue, { color: '#E24B4A' }]}>{MOCK_OVERVIEW.weakestSubject.value}%</Text>
              </View>
            </GlassSurface>
          </>
        )}

        {tab === 'topics' && (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
              {filterOptions.map((name) => {
                const active = name === subjectFilter;
                return (
                  <Pressable key={name} onPress={() => setSubjectFilter(name)}>
                    {active ? (
                      <View style={[styles.filterChipActive, { backgroundColor: colors.lime }]}>
                        <Text style={styles.filterChipActiveLabel}>{name}</Text>
                      </View>
                    ) : (
                      <GlassSurface borderRadius={14} style={{ marginRight: 8 }}>
                        <View style={styles.filterChip}>
                          <Text style={[styles.filterChipLabel, { color: colors.inkSoft }]}>{name}</Text>
                        </View>
                      </GlassSurface>
                    )}
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.insightCard}>
              <Lightbulb size={16} color="#B8860B" strokeWidth={2} style={{ marginTop: 1 }} />
              <Text style={[styles.insightText, { color: colors.ink }]}>
                <Text style={styles.insightBold}>{MOCK_INSIGHT.subject} — {MOCK_INSIGHT.topic}: </Text>
                {MOCK_INSIGHT.message}
              </Text>
            </View>

            <Text style={[styles.sectionLabel, { color: colors.ink }]}>WEAKEST TOPICS</Text>
            <View style={{ gap: 8, marginBottom: 18 }}>
              {MOCK_WEAKEST_TOPICS.filter(matchesFilter).map((topic) => (
                <TopicRow key={topic.name} topic={topic} color="#E24B4A" onPress={() => goToTopic(topic.name)} colors={colors} />
              ))}
            </View>

            <Text style={[styles.sectionLabel, { color: colors.ink }]}>STRONGEST TOPICS</Text>
            <View style={{ gap: 8 }}>
              {MOCK_STRONGEST_TOPICS.filter(matchesFilter).map((topic) => (
                <TopicRow key={topic.name} topic={topic} color={colors.forest1} onPress={() => goToTopic(topic.name)} colors={colors} />
              ))}
            </View>
          </>
        )}

        {tab === 'progress' && (
          <>
            {entries.length === 0 ? (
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

function TopicRow({ topic, color, onPress, colors }: { topic: TopicStat; color: string; onPress: () => void; colors: GlassColorSet }) {
  return (
    <GlassSurface borderRadius={16}>
      <Pressable style={styles.topicRow} onPress={onPress}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.topicName, { color: colors.ink }]}>{topic.name}</Text>
          <Text style={[styles.topicSubject, { color: colors.inkSoft }]}>{topic.subject}</Text>
        </View>
        <View style={styles.topicBarTrack}>
          <View style={[styles.topicBarFill, { width: `${topic.value}%`, backgroundColor: color }]} />
        </View>
        <Text style={[styles.topicValue, { color }]}>{topic.value}%</Text>
      </Pressable>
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
  content: { paddingHorizontal: 20, paddingBottom: 130 },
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

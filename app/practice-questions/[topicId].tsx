import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet, FlatList, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Bookmark, ClipboardCheck, Star } from 'lucide-react-native';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassSurface } from '../../components/ui/GlassSurface';
import { GlassTopBar } from '../../components/ui/GlassTopBar';
import { StaticGlassTabBar } from '../../components/ui/StaticGlassTabBar';
import { GlassColors } from '../../constants/glass-colors';
import { getTopic, getPracticeQuestions, getQuestionsPerTopic } from '../../services/content';
import { useBookmarks } from '../../store/BookmarksContext';
import { useCbtSession } from '../../store/CbtSessionContext';
import type { PracticeQuestion, Topic } from '../../data/mockSubjects';

/**
 * Matches 04_100_possible_questions — "Practice questions" per PRD terminology.
 * "Favourites" tab confirmed to be the same Bookmarks entity used elsewhere.
 */
export default function TopicQuestionsScreen() {
  const { topicId } = useLocalSearchParams<{ topicId: string }>();
  const router = useRouter();
  const [segment, setSegment] = useState<'list' | 'favourites'>('list');
  const [loading, setLoading] = useState(true);
  const [topic, setTopic] = useState<Topic | null>(null);
  const [questions, setQuestions] = useState<PracticeQuestion[]>([]);
  const { isBookmarked, toggleBookmark } = useBookmarks();
  const { startTopicPractice } = useCbtSession();
  const questionsPerTopic = getQuestionsPerTopic();

  useEffect(() => {
    if (!topicId) return;
    Promise.all([getTopic(topicId), getPracticeQuestions(topicId)]).then(([topicResult, qs]) => {
      setTopic(topicResult?.topic ?? null);
      setQuestions(qs);
      setLoading(false);
    });
  }, [topicId]);

  const visibleQuestions = segment === 'favourites' ? questions.filter((q) => isBookmarked(q.id)) : questions;

  return (
    <View style={styles.root}>
      <GlassBackground />
      <GlassTopBar title={topic?.name ?? 'Topic'} rightIcon={Bookmark} onRightPress={() => {}} />

      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator color={GlassColors.forest1} />
        </View>
      ) : (
        <FlatList
          data={visibleQuestions}
          keyExtractor={(q) => q.id}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <>
              <GlassSurface
                borderRadius={22}
                gradientColors={['rgba(159,203,46,0.55)', 'rgba(62,90,23,0.42)']}
                style={{ marginBottom: 16 }}
              >
                <View style={styles.topicCard}>
                  <View>
                    <Text style={styles.tcEyebrow}>Topic</Text>
                    <Text style={styles.tcTitle}>{questionsPerTopic} practice questions</Text>
                  </View>
                  <View style={styles.tcIcon}>
                    <ClipboardCheck size={20} color="#173404" strokeWidth={2} />
                  </View>
                </View>
              </GlassSurface>

              <GlassSurface borderRadius={16} style={{ marginBottom: 16 }}>
                <View style={styles.segmented}>
                  <Pressable style={[styles.segItem, segment === 'list' && styles.segItemActive]} onPress={() => setSegment('list')}>
                    <Text style={[styles.segLabel, segment === 'list' && styles.segLabelActive]}>Question list</Text>
                  </Pressable>
                  <Pressable style={[styles.segItem, segment === 'favourites' && styles.segItemActive]} onPress={() => setSegment('favourites')}>
                    <Text style={[styles.segLabel, segment === 'favourites' && styles.segLabelActive]}>Favourites</Text>
                  </Pressable>
                </View>
              </GlassSurface>
            </>
          }
          ListEmptyComponent={
            segment === 'favourites' ? (
              <Text style={styles.emptyText}>No favourites yet — tap the star on a question to save it.</Text>
            ) : (
              <Text style={styles.emptyText}>
                No sample questions yet for this topic — more are on the way from the CMS.
              </Text>
            )
          }
          renderItem={({ item, index }) => (
            <GlassSurface borderRadius={18} style={{ marginBottom: 10 }}>
              <View style={styles.qRow}>
                <View style={styles.qNum}>
                  <Text style={styles.qNumLabel}>{index + 1}</Text>
                </View>
                <Text style={styles.qText}>{item.text}</Text>
                <Pressable onPress={() => toggleBookmark(item.id)} hitSlop={8}>
                  <Star
                    size={16}
                    color={isBookmarked(item.id) ? '#E3B23C' : GlassColors.inkSoft}
                    fill={isBookmarked(item.id) ? '#E3B23C' : 'none'}
                    strokeWidth={2}
                    opacity={isBookmarked(item.id) ? 1 : 0.35}
                  />
                </Pressable>
              </View>
            </GlassSurface>
          )}
        />
      )}

      {/*
        A few sample questions exist per topic (real 100-question banks
        arrive via the CMS). "Start practice" launches the CBT engine
        using this question pool.
      */}
      <Pressable
        style={styles.ctaBtn}
        disabled={questions.length === 0}
        onPress={async () => {
          await startTopicPractice(topicId);
          router.push('/cbt/active');
        }}
      >
        <Text style={styles.ctaLabel}>Start practice ({questionsPerTopic} questions)</Text>
      </Pressable>

      <StaticGlassTabBar active="library" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: GlassColors.offWhite },
  loadingBox: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 130 },

  topicCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 18 },
  tcEyebrow: { fontSize: 11, fontFamily: 'Manrope_700Bold', color: '#173404', opacity: 0.75, marginBottom: 4 },
  tcTitle: { fontSize: 17, fontFamily: 'Manrope_800ExtraBold', color: '#0e1b03' },
  tcIcon: { width: 46, height: 46, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.5)', alignItems: 'center', justifyContent: 'center' },

  segmented: { flexDirection: 'row', padding: 4 },
  segItem: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 12 },
  segItemActive: { backgroundColor: GlassColors.lime },
  segLabel: { fontSize: 12.5, fontFamily: 'Manrope_700Bold', color: GlassColors.inkSoft, opacity: 0.6 },
  segLabelActive: { color: '#173404', opacity: 1 },

  emptyText: { fontSize: 13, fontFamily: 'Manrope_600SemiBold', color: GlassColors.inkSoft, opacity: 0.6, textAlign: 'center', paddingVertical: 24 },

  qRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 14 },
  qNum: { width: 24, height: 24, borderRadius: 8, backgroundColor: 'rgba(110,154,44,0.3)', alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  qNumLabel: { fontSize: 11.5, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
  qText: { flex: 1, fontSize: 13.5, fontFamily: 'Manrope_600SemiBold', color: GlassColors.ink, lineHeight: 19 },

  ctaBtn: {
    position: 'absolute', left: 20, right: 20, bottom: 104, padding: 16, borderRadius: 18, alignItems: 'center',
    backgroundColor: GlassColors.lime, borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)',
  },
  ctaLabel: { fontSize: 14.5, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
});

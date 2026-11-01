import React, { useMemo } from 'react';
import { View, Text, FlatList, Pressable, StyleSheet } from 'react-native';
import { Star } from 'lucide-react-native';
import { GlassBackground } from '../components/ui/GlassBackground';
import { GlassSurface } from '../components/ui/GlassSurface';
import { GlassTopBar } from '../components/ui/GlassTopBar';
import { StaticGlassTabBar } from '../components/ui/StaticGlassTabBar';
import { ErrorState, LoadingState } from '../components/ui/AsyncState';
import { useTheme } from '../store/ThemeContext';
import { useBookmarks } from '../store/BookmarksContext';
import { useAsync } from '../hooks/useAsync';
import { getQuestionsByIds } from '../services/content';
import { RichText } from '../components/content/RichText';
import { QuestionImages } from '../components/content/QuestionImages';

/**
 * Bookmarks — the student's saved questions, read live from the CMS by id
 * (the ids themselves are stored in Supabase; see BookmarksContext). It
 * used to look them up in a bundled sample question list. Questions that
 * are no longer published, or sit in a premium section the student
 * hasn't unlocked, are simply not returned by the server.
 */
export default function BookmarksScreen() {
  const { colors } = useTheme();
  const { bookmarkedIds, toggleBookmark, loading: idsLoading } = useBookmarks();
  const ids = useMemo(() => [...bookmarkedIds].sort(), [bookmarkedIds]);
  const idsKey = ids.join(',');

  const { data, loading, error, reload } = useAsync(
    () => (ids.length > 0 ? getQuestionsByIds(ids) : Promise.resolve([])),
    [idsKey],
    !idsLoading
  );
  const questions = (data ?? []).filter((q) => bookmarkedIds.has(q.id));

  return (
    <View style={[styles.root, { backgroundColor: colors.offWhite }]}>
      <GlassBackground />
      <GlassTopBar title="Bookmarks" />
      {idsLoading || (loading && !data) ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <FlatList
          data={questions}
          keyExtractor={(q) => q.id}
          contentContainerStyle={styles.content}
          ListEmptyComponent={<Text style={[styles.emptyText, { color: colors.inkSoft }]}>No bookmarks yet.</Text>}
          renderItem={({ item }) => (
            <GlassSurface borderRadius={18} style={{ marginBottom: 10 }}>
              <View style={styles.row}>
                <RichText text={item.text} style={[styles.text, { color: colors.ink }]} />
                <QuestionImages images={item.images} slot="QUESTION" />
                {item.type === 'THEORY' && item.modelAnswer ? (
                  <RichText text={item.modelAnswer} style={[styles.answer, { color: colors.inkSoft }]} />
                ) : null}
                <Pressable style={styles.removeBtn} onPress={() => toggleBookmark(item.id)} accessibilityLabel="Remove bookmark">
                  <Star size={16} color={colors.forest1} fill={colors.forest1} strokeWidth={2} />
                  <Text style={[styles.removeLabel, { color: colors.forest1 }]}>Remove</Text>
                </Pressable>
              </View>
            </GlassSurface>
          )}
        />
      )}
      <StaticGlassTabBar active="library" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 130 },
  emptyText: { fontSize: 13, fontFamily: 'Manrope_600SemiBold', opacity: 0.6, textAlign: 'center', paddingVertical: 24 },
  row: { padding: 14, gap: 10 },
  text: { fontSize: 13.5, fontFamily: 'Manrope_600SemiBold', lineHeight: 19 },
  answer: { fontSize: 12.5, fontFamily: 'Manrope_500Medium', lineHeight: 18 },
  removeBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' },
  removeLabel: { fontSize: 12, fontFamily: 'Manrope_700Bold' },
});

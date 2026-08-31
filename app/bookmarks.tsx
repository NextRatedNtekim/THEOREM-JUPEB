import React from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';
import { GlassBackground } from '../components/ui/GlassBackground';
import { GlassSurface } from '../components/ui/GlassSurface';
import { GlassTopBar } from '../components/ui/GlassTopBar';
import { StaticGlassTabBar } from '../components/ui/StaticGlassTabBar';
import { GlassColors } from '../constants/glass-colors';
import { useBookmarks } from '../store/BookmarksContext';
import { MOCK_QUESTIONS } from '../data/mockSubjects';

/**
 * No dedicated "Bookmarks" screen design was provided — only the
 * Favourites tab inside Topic Questions. This is a minimal list view
 * over the same bookmarks store so the Library row has somewhere to
 * go; replace with a real design once one exists.
 */
export default function BookmarksScreen() {
  const { isBookmarked } = useBookmarks();
  const allQuestions = Object.values(MOCK_QUESTIONS).flat();
  const bookmarked = allQuestions.filter((q) => isBookmarked(q.id));

  return (
    <View style={styles.root}>
      <GlassBackground />
      <GlassTopBar title="Bookmarks" />
      <FlatList
        data={bookmarked}
        keyExtractor={(q) => q.id}
        contentContainerStyle={styles.content}
        ListEmptyComponent={<Text style={styles.emptyText}>No bookmarks yet.</Text>}
        renderItem={({ item }) => (
          <GlassSurface borderRadius={18} style={{ marginBottom: 10 }}>
            <View style={styles.row}>
              <Text style={styles.text}>{item.text}</Text>
            </View>
          </GlassSurface>
        )}
      />
      <StaticGlassTabBar active="library" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: GlassColors.offWhite },
  content: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 130 },
  emptyText: { fontSize: 13, fontFamily: 'Manrope_600SemiBold', color: GlassColors.inkSoft, opacity: 0.6, textAlign: 'center', paddingVertical: 24 },
  row: { padding: 14 },
  text: { fontSize: 13.5, fontFamily: 'Manrope_600SemiBold', color: GlassColors.ink, lineHeight: 19 },
});

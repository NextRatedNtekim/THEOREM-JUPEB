import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassBackground } from '../components/ui/GlassBackground';
import { GlassTopBar } from '../components/ui/GlassTopBar';
import { StaticGlassTabBar } from '../components/ui/StaticGlassTabBar';
import { useTheme } from '../store/ThemeContext';

/**
 * Stub — PRD section 11 defines the Download Center's content and
 * behavior, but no UI design has been provided yet. Library's "PDF
 * resources" row routes here per your confirmation that it's a
 * shortcut into this screen, not a separate content type.
 */
export default function DownloadCenterScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  return (
    <View style={[styles.root, { backgroundColor: colors.offWhite }]}>
      <GlassBackground />
      <GlassTopBar title="Download Center" />
      <View style={[styles.content, { paddingTop: insets.top + 40 }]}>
        <Text style={[styles.title, { color: colors.ink }]}>Design pending</Text>
        <Text style={[styles.subtitle, { color: colors.inkSoft }]}>
          Download Center UI hasn't been designed yet. Per PRD section 11 this will organize
          downloadable content by Subject → Course Outline / Study Notes / Practice Questions /
          Past Questions, with download status, progress and an Update All action.
        </Text>
      </View>
      <StaticGlassTabBar active="library" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { flex: 1, alignItems: 'center', paddingHorizontal: 40 },
  title: { fontSize: 18, fontFamily: 'Manrope_800ExtraBold', marginBottom: 8 },
  subtitle: { fontSize: 13, fontFamily: 'Manrope_600SemiBold', opacity: 0.65, textAlign: 'center', lineHeight: 19 },
});

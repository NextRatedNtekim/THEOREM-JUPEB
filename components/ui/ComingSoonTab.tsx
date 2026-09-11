import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassBackground } from './GlassBackground';
import { GlassColors } from '../../constants/glass-colors';
import { Typography } from '../../constants/typography';

export function ComingSoonTab({ label }: { label: string }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.root}>
      <GlassBackground />
      <View style={[styles.content, { paddingTop: insets.top + 40 }]}>
        <Text style={styles.title}>{label}</Text>
        <Text style={styles.subtitle}>Design pending — this tab isn't built yet.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: GlassColors.offWhite },
  content: { flex: 1, alignItems: 'center', paddingHorizontal: 40 },
  title: { ...Typography.title, color: GlassColors.ink, marginBottom: 8 },
  subtitle: { ...Typography.bodySmall, color: GlassColors.inkSoft, opacity: 0.6, textAlign: 'center' },
});

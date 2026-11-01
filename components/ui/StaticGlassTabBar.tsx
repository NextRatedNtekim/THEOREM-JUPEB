import React from 'react';
import { View, Text, Pressable, StyleSheet, Platform, ViewStyle } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { GlassColors } from '../../constants/glass-colors';
import { useTheme } from '../../store/ThemeContext';

const TABS = [
  { key: 'index', href: '/(tabs)', icon: 'home', label: 'Home' },
  { key: 'library', href: '/(tabs)/library', icon: 'menu-book', label: 'Library' },
  { key: 'cbt', href: '/(tabs)/cbt', icon: 'quiz', label: 'CBT' },
  { key: 'analytics', href: '/(tabs)/analytics', icon: 'bar-chart', label: 'Analytics' },
  { key: 'profile', href: '/(tabs)/profile', icon: 'person', label: 'Profile' },
] as const;

export function StaticGlassTabBar({ active }: { active: (typeof TABS)[number]['key'] }) {
  const router = useRouter();
  const { colors } = useTheme();
  return (
    <View style={styles.wrapper}>
      <View style={[styles.container, { boxShadow: `0 0 0 1px ${colors.edge}, 0 12px 28px ${colors.shadow}` } as ViewStyle]}>
        <View style={[styles.fill, { backgroundColor: colors.tabBarFill, borderColor: colors.tabBarBorder }]} />
        <View style={styles.row}>
          {TABS.map((tab) => {
            const focused = tab.key === active;
            return (
              <Pressable key={tab.key} style={styles.tabItem} onPress={() => router.replace(tab.href as any)}>
                {focused ? (
                  <LinearGradient colors={[GlassColors.lime, GlassColors.forest2]} style={styles.activeIconWrap}>
                    <MaterialIcons name={tab.icon} size={18} color={GlassColors.forest1} />
                  </LinearGradient>
                ) : (
                  <MaterialIcons name={tab.icon} size={21} color={colors.inkSoft} style={{ opacity: 0.8 }} />
                )}
                <Text style={[styles.label, { color: colors.inkSoft }, focused && { color: colors.ink, opacity: 1 }]}>{tab.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { position: 'absolute', left: 16, right: 16, bottom: 22 },
  container: { borderRadius: 28 },
  fill: { ...StyleSheet.absoluteFillObject, borderWidth: 1, borderRadius: 28 },
  row: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 6 },
  tabItem: { alignItems: 'center', gap: 3, width: 56 },
  activeIconWrap: { width: 38, height: 30, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  label: { fontSize: 9.5, fontFamily: 'Manrope_700Bold', opacity: 0.85 },
});

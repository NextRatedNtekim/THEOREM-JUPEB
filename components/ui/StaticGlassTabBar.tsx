import React from 'react';
import { View, Text, Pressable, StyleSheet, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Home, BookOpen, ClipboardList, BarChart3, User } from 'lucide-react-native';
import { GlassColors } from '../../constants/glass-colors';

const TABS = [
  { key: 'index', href: '/(tabs)', icon: Home, label: 'Home' },
  { key: 'library', href: '/(tabs)/library', icon: BookOpen, label: 'Library' },
  { key: 'cbt', href: '/(tabs)/cbt', icon: ClipboardList, label: 'CBT' },
  { key: 'analytics', href: '/(tabs)/analytics', icon: BarChart3, label: 'Analytics' },
  { key: 'profile', href: '/(tabs)/profile', icon: User, label: 'Profile' },
] as const;

/**
 * Every Liquid Glass mockup keeps the floating tab bar visible even on
 * pushed detail screens (Study Notes, Practice Questions, etc.), which
 * are one level deeper than the tab routes themselves. expo-router's
 * <Tabs> only renders its bar for screens inside the (tabs) group, so
 * this is a visual-only twin used on those pushed screens — same look,
 * navigates by replacing into the matching tab. Purely a navigation-
 * architecture choice, not a visual design change.
 */
export function StaticGlassTabBar({ active }: { active: (typeof TABS)[number]['key'] }) {
  const router = useRouter();

  return (
    <View style={styles.wrapper}>
      <View style={styles.container}>
        <BlurView intensity={Platform.OS === 'web' ? 0 : 50} tint="light" style={StyleSheet.absoluteFill} />
        <View style={styles.fill} />
        <View style={styles.row}>
          {TABS.map((tab) => {
            const focused = tab.key === active;
            const Icon = tab.icon;
            return (
              <Pressable key={tab.key} style={styles.tabItem} onPress={() => router.replace(tab.href as any)}>
                {focused ? (
                  <LinearGradient colors={[GlassColors.lime, GlassColors.forest2]} style={styles.activeIconWrap}>
                    <Icon size={17} color={GlassColors.forest1} strokeWidth={2.3} />
                  </LinearGradient>
                ) : (
                  <Icon size={20} color={GlassColors.inkSoft} strokeWidth={2} opacity={0.55} />
                )}
                <Text style={[styles.label, focused && styles.labelActive]}>{tab.label}</Text>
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
  container: {
    borderRadius: 28,
    overflow: 'hidden',
    shadowColor: '#12140F',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.22,
    shadowRadius: 28,
    elevation: 10,
  },
  fill: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    borderRadius: 28,
  },
  row: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 6 },
  tabItem: { alignItems: 'center', gap: 3, width: 56 },
  activeIconWrap: { width: 38, height: 30, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  label: { fontSize: 9.5, fontFamily: 'Manrope_700Bold', color: GlassColors.inkSoft, opacity: 0.55 },
  labelActive: { opacity: 1, color: GlassColors.ink },
});

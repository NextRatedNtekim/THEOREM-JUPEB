import React from 'react';
import { View, Text, Pressable, StyleSheet, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { MaterialIcons } from '@expo/vector-icons';
import { GlassColors } from '../../constants/glass-colors';

const TABS = [
  { key: 'index', href: '/(tabs)', icon: 'home', label: 'Home' },
  { key: 'library', href: '/(tabs)/library', icon: 'menu-book', label: 'Library' },
  { key: 'cbt', href: '/(tabs)/cbt', icon: 'quiz', label: 'CBT' },
  { key: 'analytics', href: '/(tabs)/analytics', icon: 'bar-chart', label: 'Analytics' },
  { key: 'profile', href: '/(tabs)/profile', icon: 'person', label: 'Profile' },
] as const;

export function StaticGlassTabBar({ active }: { active: (typeof TABS)[number]['key'] }) {
  const router = useRouter();
  return (
    <View style={styles.wrapper}>
      <View style={styles.container}>
        <BlurView intensity={Platform.OS === 'web' ? 0 : 34} tint="light" style={StyleSheet.absoluteFill} />
        <View style={styles.fill} />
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
                  <MaterialIcons name={tab.icon} size={21} color={GlassColors.inkSoft} style={{ opacity: 0.55 }} />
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
  container: { borderRadius: 28, overflow: 'hidden', shadowColor: '#12140F', shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.22, shadowRadius: 28, elevation: 10 },
  fill: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(255,255,255,0.82)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.75)', borderRadius: 28 },
  row: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 6 },
  tabItem: { alignItems: 'center', gap: 3, width: 56 },
  activeIconWrap: { width: 38, height: 30, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  label: { fontSize: 9.5, fontFamily: 'Manrope_700Bold', color: GlassColors.inkSoft, opacity: 0.55 },
  labelActive: { opacity: 1, color: GlassColors.ink },
});

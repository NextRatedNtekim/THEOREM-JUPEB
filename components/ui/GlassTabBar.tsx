import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Platform } from 'react-native';
import { Home, BookOpen, ClipboardList, BarChart3, User } from 'lucide-react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { GlassColors } from '../../constants/glass-colors';
import { Typography } from '../../constants/typography';

const ICONS: Record<string, any> = {
  index: Home,
  library: BookOpen,
  cbt: ClipboardList,
  analytics: BarChart3,
  profile: User,
};

const LABELS: Record<string, string> = {
  index: 'Home',
  library: 'Library',
  cbt: 'CBT',
  analytics: 'Analytics',
  profile: 'Profile',
};

/** Matches .tabbar in every Liquid Glass mockup: floating rounded glass pill. */
export function GlassTabBar({ state, navigation }: BottomTabBarProps) {
  return (
    <View style={styles.wrapper}>
      <View style={styles.container}>
        <BlurView
          intensity={Platform.OS === 'web' ? 0 : 50}
          tint="light"
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.fill} />
        <View style={styles.row}>
          {state.routes.map((route, index) => {
            const focused = state.index === index;
            const Icon = ICONS[route.name] ?? Home;
            const label = LABELS[route.name] ?? route.name;

            return (
              <Pressable
                key={route.key}
                onPress={() => navigation.navigate(route.name)}
                style={styles.tabItem}
              >
                {focused ? (
                  <LinearGradient
                    colors={[GlassColors.lime, GlassColors.forest2]}
                    style={styles.activeIconWrap}
                  >
                    <Icon size={17} color={GlassColors.forest1} strokeWidth={2.3} />
                  </LinearGradient>
                ) : (
                  <Icon size={20} color={GlassColors.inkSoft} strokeWidth={2} opacity={0.55} />
                )}
                <Text style={[styles.label, focused && styles.labelActive]}>{label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 22,
  },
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
  row: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 6,
  },
  tabItem: { alignItems: 'center', gap: 3, width: 56 },
  activeIconWrap: {
    width: 38,
    height: 30,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  label: {
    ...Typography.caption,
    fontSize: 9.5,
    color: GlassColors.inkSoft,
    opacity: 0.55,
  },
  labelActive: { opacity: 1, color: GlassColors.ink },
});

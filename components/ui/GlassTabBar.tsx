import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { GlassColors } from '../../constants/glass-colors';
import { Typography } from '../../constants/typography';
import { useTheme } from '../../store/ThemeContext';

/**
 * Icon system: Material Icons (via @expo/vector-icons) for navigation —
 * a bundled local font, so it renders correctly on Android without
 * depending on a remote web font. Lucide stays reserved for
 * decorative/expressive UI (empty states, the Premium badge, etc.)
 * per the icon-system spec.
 */
const ICON_NAMES: Record<string, keyof typeof MaterialIcons.glyphMap> = {
  index: 'home',
  library: 'menu-book',
  cbt: 'quiz',
  analytics: 'bar-chart',
  profile: 'person',
};
const LABELS: Record<string, string> = { index: 'Home', library: 'Library', cbt: 'CBT', analytics: 'Analytics', profile: 'Profile' };

export function GlassTabBar({ state, navigation }: BottomTabBarProps) {
  const { colors, scheme } = useTheme();
  return (
    <View style={styles.wrapper}>
      <View style={styles.container}>
        <BlurView intensity={Platform.OS === 'web' ? 0 : 34} tint={scheme === 'dark' ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
        <View style={[styles.fill, { backgroundColor: colors.tabBarFill, borderColor: colors.tabBarBorder }]} />
        <View style={styles.row}>
          {state.routes.map((route, index) => {
            const focused = state.index === index;
            const iconName = ICON_NAMES[route.name] ?? 'home';
            const label = LABELS[route.name] ?? route.name;
            return (
              <Pressable
                key={route.key}
                onPress={() => navigation.navigate(route.name)}
                style={styles.tabItem}
                accessibilityRole="tab"
                accessibilityState={{ selected: focused }}
                accessibilityLabel={label}
              >
                {focused ? (
                  <LinearGradient colors={[GlassColors.lime, GlassColors.forest2]} style={styles.activeIconWrap}>
                    <MaterialIcons name={iconName} size={18} color={GlassColors.forest1} />
                  </LinearGradient>
                ) : (
                  <MaterialIcons name={iconName} size={21} color={colors.inkSoft} style={{ opacity: 0.55 }} />
                )}
                <Text style={[styles.label, { color: colors.inkSoft }, focused && { color: colors.ink, opacity: 1 }]}>{label}</Text>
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
  container: { borderRadius: 50, overflow: 'hidden', shadowColor: '#12140F', shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.22, shadowRadius: 28, elevation: 10 },
  // Section 9: more opaque + subtle blur than before (was rgba(...,0.55)
  // with intensity 50) — still a glass surface, just less see-through.
  // Fill/border colors come from the theme (see the inline style above).
  fill: { ...StyleSheet.absoluteFillObject, borderWidth: 1, borderRadius: 28 },
  row: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 6 },
  tabItem: { alignItems: 'center', gap: 3, width: 56 },
  activeIconWrap: { width: 38, height: 30, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  label: { ...Typography.caption, fontSize: 9.5, opacity: 0.55 },
});

import React from 'react';
import { Tabs } from 'expo-router';
import { GlassTabBar } from '../../components/ui/GlassTabBar';

/**
 * Every Liquid Glass mockup shows the same 5-item tab bar (Home,
 * Library, CBT, Analytics, Profile) even on screens that are really
 * pushed sub-pages of Library. Only Home + Library have real designs
 * so far — cbt/analytics/profile render a "coming soon" placeholder
 * (see each file) so the tab bar works without inventing their UI.
 */
export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <GlassTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="library" options={{ title: 'Library' }} />
      <Tabs.Screen name="cbt" options={{ title: 'CBT' }} />
      <Tabs.Screen name="analytics" options={{ title: 'Analytics' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
}

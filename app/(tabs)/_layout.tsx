import React from 'react';
import { Tabs } from 'expo-router';
import { GlassTabBar } from '../../components/ui/GlassTabBar';
import { useOfflineSync } from '../../hooks/useOfflineSync';

export default function TabsLayout() {
  useOfflineSync();
  return (
    <Tabs tabBar={(props) => <GlassTabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="library" options={{ title: 'Library' }} />
      <Tabs.Screen name="cbt" options={{ title: 'CBT' }} />
      <Tabs.Screen name="analytics" options={{ title: 'Analytics' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
}

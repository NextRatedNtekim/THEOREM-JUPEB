import React, { useState } from 'react';
import { View, Text, FlatList, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { CloudDownload, Lightbulb, CalendarClock, Crown, Megaphone, CheckCheck } from 'lucide-react-native';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassSurface } from '../../components/ui/GlassSurface';
import { GlassTopBar } from '../../components/ui/GlassTopBar';
import { GlassColors } from '../../constants/glass-colors';
import { useNotifications } from '../../store/NotificationsContext';
import type { NotificationCategory, MockNotification } from '../../data/mockNotifications';

type FilterTab = 'all' | NotificationCategory;

const FILTERS: { key: FilterTab; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'content', label: 'Content updates' },
  { key: 'reminders', label: 'Reminders' },
  { key: 'premium', label: 'Premium' },
  { key: 'announcements', label: 'Announcements' },
];

const CATEGORY_ICON: Record<NotificationCategory, any> = {
  content: CloudDownload,
  reminders: CalendarClock,
  premium: Crown,
  announcements: Megaphone,
};

const CATEGORY_TINT: Record<NotificationCategory, { bg: string; fg: string }> = {
  content: { bg: 'rgba(110,154,44,0.28)', fg: '#173404' },
  reminders: { bg: 'rgba(250,199,117,0.32)', fg: '#854f0b' },
  premium: { bg: 'rgba(159,203,46,0.35)', fg: '#173404' },
  announcements: { bg: 'rgba(227,178,60,0.25)', fg: '#B8860B' },
};

/**
 * Matches Screen 25. Tap-to-navigate destinations on each notification
 * are my own reasonable addition (not shown in the mockup, which is
 * static) — see data/mockNotifications.ts `route` field.
 */
export default function NotificationsScreen() {
  const router = useRouter();
  const { notifications, markAsRead, markAllAsRead } = useNotifications();
  const [filter, setFilter] = useState<FilterTab>('all');

  const filtered = filter === 'all' ? notifications : notifications.filter((n) => n.category === filter);
  const grouped: Record<string, MockNotification[]> = {};
  filtered.forEach((n) => {
    grouped[n.dayGroup] = grouped[n.dayGroup] ?? [];
    grouped[n.dayGroup].push(n);
  });

  const handlePress = (n: MockNotification) => {
    markAsRead(n.id);
    if (n.route) router.push(n.route as any);
  };

  return (
    <View style={styles.root}>
      <GlassBackground />
      <GlassTopBar title="Notifications" rightIcon={CheckCheck} onRightPress={markAllAsRead} />

      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={FILTERS}
        keyExtractor={(f) => f.key}
        style={styles.filterRow}
        contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
        renderItem={({ item }) => {
          const active = item.key === filter;
          return (
            <Pressable onPress={() => setFilter(item.key)}>
              {active ? (
                <View style={styles.filterChipActive}>
                  <Text style={styles.filterChipActiveLabel}>{item.label}</Text>
                </View>
              ) : (
                <GlassSurface borderRadius={14}>
                  <View style={styles.filterChip}>
                    <Text style={styles.filterChipLabel}>{item.label}</Text>
                  </View>
                </GlassSurface>
              )}
            </Pressable>
          );
        }}
      />

      <FlatList
        data={Object.entries(grouped)}
        keyExtractor={([day]) => day}
        contentContainerStyle={styles.content}
        ListEmptyComponent={<Text style={styles.emptyText}>No notifications in this category.</Text>}
        renderItem={({ item: [day, items] }) => (
          <View style={{ marginBottom: 18 }}>
            <Text style={styles.dayLabel}>{day}</Text>
            <View style={{ gap: 8 }}>
              {items.map((n) => {
                const Icon = CATEGORY_ICON[n.category];
                const tint = CATEGORY_TINT[n.category];
                return (
                  <GlassSurface key={n.id} borderRadius={16} tint={n.read ? 'light' : 'strong'}>
                    <Pressable style={styles.notifRow} onPress={() => handlePress(n)}>
                      <View style={[styles.notifIcon, { backgroundColor: tint.bg }]}>
                        <Icon size={16} color={tint.fg} strokeWidth={2} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.notifTitle, !n.read && styles.notifTitleUnread]}>{n.title}</Text>
                        <Text style={styles.notifBody} numberOfLines={2}>{n.body}</Text>
                        <Text style={styles.notifTime}>{n.time}</Text>
                      </View>
                      {!n.read && <View style={styles.unreadDot} />}
                    </Pressable>
                  </GlassSurface>
                );
              })}
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: GlassColors.offWhite },
  filterRow: { marginBottom: 12, flexGrow: 0 },
  filterChip: { paddingHorizontal: 16, paddingVertical: 9 },
  filterChipLabel: { fontSize: 12.5, fontFamily: 'Manrope_700Bold', color: GlassColors.inkSoft, opacity: 0.65 },
  filterChipActive: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 14, backgroundColor: GlassColors.lime },
  filterChipActiveLabel: { fontSize: 12.5, fontFamily: 'Manrope_700Bold', color: '#173404' },
  content: { paddingHorizontal: 20, paddingBottom: 40 },
  emptyText: { fontSize: 13, fontFamily: 'Manrope_600SemiBold', color: GlassColors.inkSoft, opacity: 0.6, textAlign: 'center', paddingVertical: 40 },
  dayLabel: { fontSize: 12, fontFamily: 'Manrope_700Bold', color: GlassColors.inkSoft, opacity: 0.6, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.4 },
  notifRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 14 },
  notifIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  notifTitle: { fontSize: 13.5, fontFamily: 'Manrope_700Bold', color: GlassColors.ink },
  notifTitleUnread: { fontFamily: 'Manrope_800ExtraBold' },
  notifBody: { fontSize: 12, fontFamily: 'Manrope_600SemiBold', color: GlassColors.inkSoft, opacity: 0.7, marginTop: 2, lineHeight: 17 },
  notifTime: { fontSize: 10.5, fontFamily: 'Manrope_600SemiBold', color: GlassColors.inkSoft, opacity: 0.45, marginTop: 4 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: GlassColors.forest2, marginTop: 4 },
});

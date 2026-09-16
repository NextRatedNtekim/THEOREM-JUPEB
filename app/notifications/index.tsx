import React, { useState } from 'react';
import { View, Text, FlatList, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { CloudDownload, Lightbulb, CalendarClock, Crown, Megaphone, CheckCheck } from 'lucide-react-native';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassSurface } from '../../components/ui/GlassSurface';
import { GlassTopBar } from '../../components/ui/GlassTopBar';
import { useTheme } from '../../store/ThemeContext';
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
  const { colors } = useTheme();
  const { notifications, markAsRead, markAllAsRead } = useNotifications();
  const [filter, setFilter] = useState<FilterTab>('all');
  const [filterScrollX, setFilterScrollX] = useState(0);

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
    <View style={[styles.root, { backgroundColor: colors.offWhite }]}>
      <GlassBackground />
      <GlassTopBar title="Notifications" rightIcon={CheckCheck} onRightPress={markAllAsRead} />

      <View style={styles.filterRowWrap}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={FILTERS}
          keyExtractor={(f) => f.key}
          style={styles.filterRow}
          contentContainerStyle={styles.filterRowContent}
          onScroll={(e) => setFilterScrollX(e.nativeEvent.contentOffset.x)}
          scrollEventThrottle={32}
          renderItem={({ item }) => {
            const active = item.key === filter;
            return (
              <Pressable onPress={() => setFilter(item.key)}>
                {active ? (
                  <View style={[styles.filterChipActive, { backgroundColor: colors.lime }]}>
                    <Text style={styles.filterChipActiveLabel}>{item.label}</Text>
                  </View>
                ) : (
                  <GlassSurface borderRadius={14}>
                    <View style={styles.filterChip}>
                      <Text style={[styles.filterChipLabel, { color: colors.inkSoft }]}>{item.label}</Text>
                    </View>
                  </GlassSurface>
                )}
              </Pressable>
            );
          }}
        />
        {/* Fade hints: right edge always shows there's more to scroll to;
            left edge only appears once you've actually scrolled away
            from the start, matching the pattern used in Twitter/IG-style
            category tabs. pointerEvents="none" so they never block taps
            on the chips underneath. */}
        {filterScrollX > 4 && (
          <LinearGradient
            colors={[colors.offWhite, 'transparent']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.filterFadeLeft}
            pointerEvents="none"
          />
        )}
        <LinearGradient
          colors={['transparent', colors.offWhite]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.filterFadeRight}
          pointerEvents="none"
        />
      </View>

      <FlatList
        data={Object.entries(grouped)}
        keyExtractor={([day]) => day}
        contentContainerStyle={styles.content}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={[styles.emptyText, { color: colors.inkSoft }]}>No notifications in this category.</Text>
          </View>
        }
        renderItem={({ item: [day, items] }) => (
          <View style={styles.dayGroup}>
            <Text style={[styles.dayLabel, { color: colors.inkSoft }]}>{day}</Text>
            <View style={styles.dayGroupList}>
              {items.map((n) => {
                const Icon = CATEGORY_ICON[n.category];
                const tint = CATEGORY_TINT[n.category];
                return (
                  <GlassSurface key={n.id} borderRadius={20} tint={n.read ? 'light' : 'strong'}>
                    <Pressable style={styles.notifRow} onPress={() => handlePress(n)}>
                      <View style={[styles.notifIcon, { backgroundColor: tint.bg }]}>
                        <Icon size={18} color={tint.fg} strokeWidth={2} />
                      </View>
                      <View style={styles.notifTextCol}>
                        <View style={styles.notifTitleRow}>
                          <Text style={[styles.notifTitle, { color: colors.ink }, !n.read && styles.notifTitleUnread]}>{n.title}</Text>
                          {!n.read && <View style={[styles.unreadDot, { backgroundColor: colors.forest2 }]} />}
                        </View>
                        <Text style={[styles.notifBody, { color: colors.inkSoft }]} numberOfLines={2}>{n.body}</Text>
                        <Text style={[styles.notifTime, { color: colors.inkSoft }]}>{n.time}</Text>
                      </View>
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
  root: { flex: 1 },
  filterRowWrap: { marginTop: 4, marginBottom: 18, position: 'relative' },
  filterRow: { flexGrow: 0 },
  filterRowContent: { paddingHorizontal: 20, gap: 10 },
  filterFadeLeft: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 28 },
  filterFadeRight: { position: 'absolute', right: 0, top: 0, bottom: 0, width: 28 },
  filterChip: { paddingHorizontal: 18, paddingVertical: 11 },
  filterChipLabel: { fontSize: 13, fontFamily: 'Manrope_700Bold', opacity: 0.65 },
  filterChipActive: { paddingHorizontal: 18, paddingVertical: 11, borderRadius: 14 },
  filterChipActiveLabel: { fontSize: 13, fontFamily: 'Manrope_700Bold', color: '#173404' },
  content: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 48 },
  emptyState: { paddingVertical: 60, alignItems: 'center' },
  emptyText: { fontSize: 13.5, fontFamily: 'Manrope_600SemiBold', opacity: 0.6, textAlign: 'center' },
  dayGroup: { marginBottom: 26 },
  dayGroupList: { gap: 12 },
  dayLabel: { fontSize: 12.5, fontFamily: 'Manrope_700Bold', opacity: 0.55, marginBottom: 12, textTransform: 'uppercase', letterSpacing: 0.6 },
  notifRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 14, padding: 18 },
  notifIcon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  notifTextCol: { flex: 1, gap: 4 },
  notifTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  notifTitle: { flex: 1, fontSize: 14, fontFamily: 'Manrope_700Bold', lineHeight: 19 },
  notifTitleUnread: { fontFamily: 'Manrope_800ExtraBold' },
  notifBody: { fontSize: 12.5, fontFamily: 'Manrope_600SemiBold', opacity: 0.7, lineHeight: 18 },
  notifTime: { fontSize: 11, fontFamily: 'Manrope_600SemiBold', opacity: 0.45, marginTop: 2 },
  unreadDot: { width: 7, height: 7, borderRadius: 4, flexShrink: 0 },
});

import React, { createContext, useContext, useState, useCallback, useMemo, useEffect, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { useAuth } from './AuthContext';

/**
 * Notification inbox — REAL, fed by push notifications the CMS actually
 * sends to this device (see lib/push.ts for token registration).
 *
 * The CMS has no "inbox" API — it only pushes — so the inbox is built from
 * what this device receives, and kept in AsyncStorage per account (so it
 * survives restarts and never shows one student's messages to another).
 * It starts empty. The old hard-coded sample notifications are gone.
 *
 * A push can carry `data: { category, route }` to choose the inbox filter
 * (content | reminders | premium | announcements; default announcements)
 * and an in-app screen to open on tap (e.g. "/(tabs)/cbt").
 */
export type NotificationCategory = 'content' | 'reminders' | 'premium' | 'announcements';

export type AppNotification = {
  id: string;
  category: NotificationCategory;
  title: string;
  body: string;
  receivedAt: number;
  read: boolean;
  route?: string;
};

/** Shape the notifications screen renders. */
export type NotificationView = AppNotification & { time: string; dayGroup: string };

type NotificationsContextValue = {
  notifications: NotificationView[];
  unreadCount: number;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
};

const NotificationsContext = createContext<NotificationsContextValue | null>(null);

const MAX_STORED = 100;
const CATEGORIES: NotificationCategory[] = ['content', 'reminders', 'premium', 'announcements'];

function dayGroupOf(ts: number): string {
  const now = new Date();
  const d = new Date(ts);
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  if (ts >= startOfToday) return 'Today';
  if (ts >= startOfToday - 86_400_000) return 'Yesterday';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function timeLabelOf(ts: number): string {
  const mins = Math.floor((Date.now() - ts) / 60_000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  return new Date(ts).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

function fromExpo(n: Notifications.Notification): AppNotification {
  const data = (n.request.content.data ?? {}) as { category?: string; route?: string };
  return {
    id: n.request.identifier,
    category: CATEGORIES.includes(data.category as NotificationCategory) ? (data.category as NotificationCategory) : 'announcements',
    title: n.request.content.title ?? 'THEOREM',
    body: n.request.content.body ?? '',
    receivedAt: n.date ? n.date * (n.date < 1e12 ? 1000 : 1) : Date.now(),
    read: false,
    route: typeof data.route === 'string' ? data.route : undefined,
  };
}

export function NotificationsProvider({ children }: { children: React.ReactNode }) {
  const { user, status } = useAuth();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [, forceTick] = useState(0);
  const loadedFor = useRef<string | null>(null);

  const storageKey = user ? `theorem:notifications:${user.id}` : null;

  const addMany = useCallback((incoming: AppNotification[]) => {
    setItems((prev) => {
      const known = new Set(prev.map((p) => p.id));
      const fresh = incoming.filter((n) => !known.has(n.id));
      if (fresh.length === 0) return prev;
      return [...fresh, ...prev].sort((a, b) => b.receivedAt - a.receivedAt).slice(0, MAX_STORED);
    });
  }, []);

  // Load this account's saved inbox (and clear it when signed out).
  useEffect(() => {
    if (status === 'loading') return;
    if (!storageKey) {
      loadedFor.current = null;
      setItems([]);
      return;
    }
    let cancelled = false;
    AsyncStorage.getItem(storageKey)
      .then((raw) => {
        if (cancelled) return;
        setItems(raw ? (JSON.parse(raw) as AppNotification[]) : []);
      })
      .catch(() => {
        if (!cancelled) setItems([]);
      })
      .finally(() => {
        if (!cancelled) loadedFor.current = storageKey;
      });
    return () => {
      cancelled = true;
    };
  }, [status, storageKey]);

  // Persist — only after the initial load for this account, so we never
  // overwrite saved notifications with an empty list.
  useEffect(() => {
    if (storageKey && loadedFor.current === storageKey) {
      AsyncStorage.setItem(storageKey, JSON.stringify(items)).catch(() => {});
    }
  }, [items, storageKey]);

  // Receive pushes while signed in.
  useEffect(() => {
    if (!user) return;
    Notifications.getPresentedNotificationsAsync()
      .then((presented) => addMany(presented.map(fromExpo)))
      .catch(() => {});
    const received = Notifications.addNotificationReceivedListener((n) => addMany([fromExpo(n)]));
    const tapped = Notifications.addNotificationResponseReceivedListener((r) => addMany([fromExpo(r.notification)]));
    return () => {
      received.remove();
      tapped.remove();
    };
  }, [user?.id, addMany]);

  // Re-render every minute so "5 min ago" labels stay honest.
  useEffect(() => {
    const t = setInterval(() => forceTick((n) => n + 1), 60_000);
    return () => clearInterval(t);
  }, []);

  const markAsRead = useCallback((id: string) => {
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const markAllAsRead = useCallback(() => {
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const notifications = useMemo<NotificationView[]>(
    () => items.map((n) => ({ ...n, time: timeLabelOf(n.receivedAt), dayGroup: dayGroupOf(n.receivedAt) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, forceTickKey()]
  );
  const unreadCount = items.filter((n) => !n.read).length;

  const value = useMemo(
    () => ({ notifications, unreadCount, markAsRead, markAllAsRead }),
    [notifications, unreadCount, markAsRead, markAllAsRead]
  );

  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>;
}

// Minute bucket so the memo above recomputes labels once a minute.
function forceTickKey() {
  return Math.floor(Date.now() / 60_000);
}

export function useNotifications() {
  const ctx = useContext(NotificationsContext);
  if (!ctx) throw new Error('useNotifications must be used within NotificationsProvider');
  return ctx;
}

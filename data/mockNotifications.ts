/**
 * MOCK — seed notifications matching Screen 25 exactly. Real push
 * notifications (PRD section 19) arrive via Expo Notifications/FCM
 * once a backend exists; store/NotificationsContext.tsx is the seam
 * that gets replaced with a real feed.
 */
export type NotificationCategory = 'content' | 'reminders' | 'premium' | 'announcements';

export type MockNotification = {
  id: string;
  category: NotificationCategory;
  title: string;
  body: string;
  time: string;
  dayGroup: 'Today' | 'Yesterday' | 'This week';
  read: boolean;
  /** Where tapping this notification should navigate — my own reasonable addition, not in the mockup. */
  route?: string;
};

export const MOCK_NOTIFICATIONS: MockNotification[] = [
  {
    id: 'n1',
    category: 'content',
    title: 'Chemistry content updated',
    body: '8 academic materials have been updated. Tap to download the latest versions.',
    time: '2 hours ago',
    dayGroup: 'Today',
    read: false,
    route: '/study-notes',
  },
  {
    id: 'n2',
    category: 'announcements',
    title: 'Chemistry — Organic Chemistry needs attention',
    body: 'Your recent accuracy in this topic is below your average.',
    time: '5 hours ago',
    dayGroup: 'Today',
    read: false,
    route: '/(tabs)/analytics',
  },
  {
    id: 'n3',
    category: 'reminders',
    title: "Time for your evening study session",
    body: "You haven't studied Biology yet today — keep your 12-day streak alive.",
    time: 'Yesterday, 7:30 PM',
    dayGroup: 'Yesterday',
    read: true,
    route: '/(tabs)',
  },
  {
    id: 'n4',
    category: 'premium',
    title: 'Premium — limited offer',
    body: 'Upgrade this week and get priority access to new CBT question sets.',
    time: 'Yesterday, 11:00 AM',
    dayGroup: 'Yesterday',
    read: true,
    route: '/premium/upgrade',
  },
  {
    id: 'n5',
    category: 'announcements',
    title: 'JUPEB exam date announced',
    body: 'The official JUPEB examination has been scheduled — check the countdown in CBT.',
    time: 'Mon, 9:00 AM',
    dayGroup: 'This week',
    read: true,
    route: '/(tabs)/cbt',
  },
  {
    id: 'n6',
    category: 'content',
    title: 'Corrected question in Physics',
    body: 'Question 45 (Waves & Optics) had an incorrect answer — it has now been fixed.',
    time: 'Mon, 8:12 AM',
    dayGroup: 'This week',
    read: true,
  },
];

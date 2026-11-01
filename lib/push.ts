import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { apiFetch } from './api';

/**
 * Push notifications — registers this device's Expo push token with the
 * CMS (`/api/push-tokens`) so the CMS can send scheduled/announcement
 * notifications. Best-effort by design: a denied permission, an emulator,
 * or a network blip must never block sign-in, so every failure is
 * swallowed (and logged in dev).
 *
 * NEW in Stage 4: the CMS already had this endpoint, but the app never
 * called it, so no student could ever receive a CMS notification.
 */
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

let registeredToken: string | null = null;

export async function registerForPush(): Promise<void> {
  try {
    // Push tokens only exist on physical devices.
    if (!Device.isDevice) return;

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'General',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }

    const existing = await Notifications.getPermissionsAsync();
    let status = existing.status;
    if (status !== 'granted') {
      status = (await Notifications.requestPermissionsAsync()).status;
    }
    if (status !== 'granted') return;

    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (!projectId) return;

    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    await apiFetch('/api/push-tokens', {
      method: 'POST',
      body: JSON.stringify({ token, platform: Platform.OS }),
    });
    registeredToken = token;
  } catch (e) {
    if (__DEV__) console.warn('[push] registration skipped:', e);
  }
}

/** Detaches this device from the signed-in student (call BEFORE signing out). */
export async function unregisterPush(): Promise<void> {
  if (!registeredToken) return;
  try {
    await apiFetch('/api/push-tokens', { method: 'DELETE', body: JSON.stringify({ token: registeredToken }) });
  } catch {
    // Offline sign-out shouldn't be blocked by this.
  }
  registeredToken = null;
}

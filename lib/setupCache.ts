import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Remembers, per account and on this device only, that the student has
 * already finished setup (their subject combination is locked in the CMS).
 *
 * Why it exists: whether setup is finished lives on the server. Asking the
 * server on every cold start meant a slow or dropped connection could not
 * tell "returning student" from "brand-new student", and the app guessed
 * wrong — sending signed-in students back through onboarding / subject and
 * university selection. With this flag a returning student is routed
 * straight into the app with no network round-trip; the server is only the
 * source of truth for students we haven't confirmed yet.
 *
 * It is a routing hint, never the data itself — the real combination is
 * still loaded from the CMS by CombinationContext, which also corrects this
 * flag if the server ever says otherwise.
 */
const PREFIX = 'theorem:setup-complete:';

export async function getCachedSetupComplete(userId: string): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(PREFIX + userId)) === '1';
  } catch {
    return false;
  }
}

export async function setCachedSetupComplete(userId: string): Promise<void> {
  try {
    await AsyncStorage.setItem(PREFIX + userId, '1');
  } catch {
    /* best effort */
  }
}

export async function clearCachedSetupComplete(userId: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(PREFIX + userId);
  } catch {
    /* best effort */
  }
}

/** Sign-out / account deletion: forget every account's flag on this device. */
export async function clearAllCachedSetupFlags(): Promise<void> {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const mine = keys.filter((k) => k.startsWith(PREFIX));
    if (mine.length) await AsyncStorage.multiRemove(mine);
  } catch {
    /* best effort */
  }
}

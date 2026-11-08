/**
 * Remembers that this student is Premium, so Premium features that work
 * offline (downloaded content, Practice CBT) don't lock a paying student out
 * just because the phone has no connection.
 *
 * This is only a convenience for offline use. The CMS decides Premium and
 * re-checks it whenever the phone is online; this copy:
 *  - is refreshed every time the status loads successfully,
 *  - stops counting after the same 7 days as offline downloads, and
 *  - is wiped on sign-out.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { OFFLINE_GRACE_MS } from '../constants/offline';

const PREFIX = 'theorem:premium-status:';

type Cached = { premiumUntil: string; verifiedAt: number };

export async function saveCachedPremium(userId: string, premiumUntil: string | null) {
  try {
    if (!premiumUntil) await AsyncStorage.removeItem(PREFIX + userId);
    else await AsyncStorage.setItem(PREFIX + userId, JSON.stringify({ premiumUntil, verifiedAt: Date.now() } satisfies Cached));
  } catch {
    // Best effort.
  }
}

/** The remembered Premium expiry if it is still usable offline, else null. */
export async function readCachedPremium(userId: string): Promise<string | null> {
  try {
    const raw = await AsyncStorage.getItem(PREFIX + userId);
    if (!raw) return null;
    const c = JSON.parse(raw) as Cached;
    const now = Date.now();
    if (now - c.verifiedAt > OFFLINE_GRACE_MS) return null; // not re-verified online for too long
    if (new Date(c.premiumUntil).getTime() <= now) return null; // Premium has ended
    return c.premiumUntil;
  } catch {
    return null;
  }
}

export async function clearCachedPremium() {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const mine = keys.filter((k) => k.startsWith(PREFIX));
    if (mine.length > 0) await AsyncStorage.multiRemove(mine);
  } catch {
    // Best effort.
  }
}

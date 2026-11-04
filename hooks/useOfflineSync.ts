import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useAuth } from '../store/AuthContext';
import { syncOfflinePacks } from '../lib/offlinePacks';
import { flushOfflineAttempts, queuedAttemptCount } from '../lib/offlineAttempts';
import { useCbtHistory } from '../store/CbtHistoryContext';

/**
 * Uploads practice finished offline as soon as the phone can reach the CMS (checked on launch,
 * on returning to the app, and once a minute while something is waiting), then refreshes History.
 *
 * Keeps downloaded packs honest: on launch and whenever the app comes back
 * to the foreground, ask the CMS (one tiny request) whether each downloaded
 * section is still allowed and whether a newer version exists. It never
 * downloads anything by itself — updates wait for the student in the
 * Download Center — and silently does nothing when offline.
 */
export function useOfflineSync() {
  const { user } = useAuth();
  const userId = user?.id;
  const { refresh: refreshHistory } = useCbtHistory();

  useEffect(() => {
    if (!userId) return;
    const uploadQueued = async () => {
      if ((await queuedAttemptCount(userId)) === 0) return;
      const result = await flushOfflineAttempts(userId);
      if (result.synced > 0) refreshHistory();
    };
    const run = () => {
      syncOfflinePacks(userId).catch(() => {});
      uploadQueued().catch(() => {});
    };
    run();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') run();
    });
    // Offline practice waits in a local queue: retry quietly until it goes through.
    const timer = setInterval(() => uploadQueued().catch(() => {}), 60_000);
    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, [userId, refreshHistory]);
}

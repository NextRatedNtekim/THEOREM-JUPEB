import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useAuth } from '../store/AuthContext';
import { syncOfflinePacks } from '../lib/offlinePacks';

/**
 * Keeps downloaded packs honest: on launch and whenever the app comes back
 * to the foreground, ask the CMS (one tiny request) whether each downloaded
 * section is still allowed and whether a newer version exists. It never
 * downloads anything by itself — updates wait for the student in the
 * Download Center — and silently does nothing when offline.
 */
export function useOfflineSync() {
  const { user } = useAuth();
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return;
    const run = () => {
      syncOfflinePacks(userId).catch(() => {});
    };
    run();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') run();
    });
    return () => sub.remove();
  }, [userId]);
}

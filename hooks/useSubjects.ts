import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage } from '../lib/api';
import { getSubjectsPayload, type Subject } from '../services/content';
import { useAuth } from '../store/AuthContext';
import { usePremium } from '../store/PremiumContext';

/**
 * Loads the live Subject → Section → Topic hierarchy from the CMS.
 * Reloads when the signed-in account changes, so one student's lock flags
 * never show for another. `refresh()` bypasses the 60-second cache.
 */
export function useSubjects() {
  const { user, status } = useAuth();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [isPremium, setIsPremium] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  const load = useCallback(
    async (force = false) => {
      if (!user) return;
      const mine = ++requestId.current;
      setLoading(true);
      try {
        const payload = await getSubjectsPayload(force);
        if (mine !== requestId.current) return;
        setSubjects(payload.subjects);
        setIsPremium(payload.isPremium);
        setError(null);
      } catch (e) {
        if (mine === requestId.current) setError(errorMessage(e, 'Could not load subjects.'));
      } finally {
        if (mine === requestId.current) setLoading(false);
      }
    },
    [user]
  );

  useEffect(() => {
    if (status === 'loading') return;
    if (!user) {
      requestId.current++;
      setSubjects([]);
      setLoading(false);
      return;
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, user?.id]);

  // Premium just switched on (or off): the lock flags in the Library are now wrong, so
  // reload them straight away instead of waiting for the 60-second cache to expire.
  const { isPremium: premiumNow } = usePremium();
  const lastPremium = useRef(premiumNow);
  useEffect(() => {
    if (lastPremium.current === premiumNow) return;
    lastPremium.current = premiumNow;
    load(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [premiumNow]);

  const reload = () => load(true);
  return { subjects, isPremium, loading, error, reload, refresh: reload };
}

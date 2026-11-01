import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage } from '../lib/api';

/**
 * Runs an async loader when `deps` change and tracks loading/error state.
 * Stale responses (from an older `deps`) are ignored, so quickly changing
 * a filter can't show the wrong list. `reload()` re-runs the loader.
 */
export function useAsync<T>(loader: () => Promise<T>, deps: unknown[], enabled = true) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const requestId = useRef(0);

  const run = useCallback(async () => {
    const mine = ++requestId.current;
    setLoading(true);
    try {
      const result = await loader();
      if (mine !== requestId.current) return;
      setData(result);
      setError(null);
      setErrorCode(null);
    } catch (e) {
      if (mine !== requestId.current) return;
      setData(null);
      setError(errorMessage(e));
      setErrorCode((e as { code?: string })?.code ?? null);
    } finally {
      if (mine === requestId.current) setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    run();
  }, [run, enabled]);

  return { data, loading, error, errorCode, reload: run };
}

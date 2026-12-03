import { useCallback, useEffect, useRef, useState } from 'react';
import { api, ApiError } from '../lib/api';

type Opsi = { interval?: number; enabled?: boolean };

export function useApi<T>(path: string | null, { interval, enabled = true }: Opsi = {}) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(path) && enabled);
  const [tick, setTick] = useState(0);
  const first = useRef(true);

  const reload = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    first.current = true;
  }, [path]);

  useEffect(() => {
    if (!path || !enabled) return undefined;
    const ctrl = new AbortController();
    if (first.current) setLoading(true);
    api<T>(path, { signal: ctrl.signal })
      .then((res) => {
        setData(res);
        setError(null);
      })
      .catch((e: unknown) => {
        if (e instanceof DOMException && e.name === 'AbortError') return;
        setError(e instanceof ApiError ? e : new ApiError(0, String(e)));
      })
      .finally(() => {
        if (!ctrl.signal.aborted) {
          setLoading(false);
          first.current = false;
        }
      });
    return () => ctrl.abort();
  }, [path, enabled, tick]);

  useEffect(() => {
    if (!interval || !path || !enabled) return undefined;
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') setTick((t) => t + 1);
    }, interval);
    return () => clearInterval(id);
  }, [interval, path, enabled]);

  return { data, error, loading, reload, setData };
}

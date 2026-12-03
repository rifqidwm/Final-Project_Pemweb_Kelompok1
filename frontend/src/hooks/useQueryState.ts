import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

type Patch<T> = Partial<Record<keyof T, string | number | undefined | null>>;

export function useQueryState<T extends Record<string, string>>(defaults: T) {
  const [sp, setSp] = useSearchParams();
  const values = { ...defaults } as T;
  for (const [k, v] of sp.entries()) (values as Record<string, string>)[k] = v;
  const set = useCallback((patch: Patch<T>, { resetPage = true }: { resetPage?: boolean } = {}) => {
    setSp((prev) => {
      const next = new URLSearchParams(prev);
      Object.entries(patch).forEach(([k, v]) => {
        if (v === undefined || v === null || v === '' || String(v) === defaults[k]) next.delete(k);
        else next.set(k, String(v));
      });
      if (resetPage && !('page' in patch)) next.delete('page');
      return next;
    }, { replace: true });
  }, [setSp, defaults]);
  return [values, set] as const;
}

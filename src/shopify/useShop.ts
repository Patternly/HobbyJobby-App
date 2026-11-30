import { useCallback, useEffect, useRef, useState } from 'react';
import { shop } from './client';

/** Small data hook: runs a Storefront query, keeps the last answer per key in memory. */
const memory = new Map<string, unknown>();

export function useShop<T>(query: string | null, variables: Record<string, unknown> = {}) {
  const key = query ? query.slice(0, 40) + JSON.stringify(variables) : '';
  const [data, setData] = useState<T | undefined>(() => memory.get(key) as T | undefined);
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(!memory.has(key) && !!query);
  const alive = useRef(true);
  const run = useCallback(async () => {
    if (!query) return;
    setLoading(true);
    setError(undefined);
    try {
      const d = await shop<T>(query, variables);
      memory.set(key, d);
      if (alive.current) setData(d);
    } catch (e) {
      if (alive.current) setError(e instanceof Error ? e.message : String(e));
    } finally {
      if (alive.current) setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => {
    alive.current = true;
    setData(memory.get(key) as T | undefined);
    run();
    return () => { alive.current = false; };
  }, [key, run]);
  return { data, error, loading, reload: run };
}

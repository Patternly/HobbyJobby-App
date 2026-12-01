import { useCallback, useEffect, useRef, useState } from 'react';
import { shop } from './client';

/** Small data hook: runs a Storefront query, keeps the last answer per key in memory. */
const memory = new Map<string, unknown>();
const keyOf = (query: string, variables: Record<string, unknown>) => query + JSON.stringify(variables); // whole query: two queries can start alike
const inflight = new Map<string, Promise<unknown>>();
const fetchedAt = new Map<string, number>();
const FRESH_MS = 5 * 60 * 1000; // answers younger than this are shown without asking the shop again

/** Starts a query before its screen opens (on touch), so the screen usually finds the answer ready. */
export function prefetch(query: string, variables: Record<string, unknown> = {}) {
  const key = keyOf(query, variables);
  if (memory.has(key) || inflight.has(key)) return;
  const p = shop(query, variables).then((d) => { memory.set(key, d); fetchedAt.set(key, Date.now()); return d; }).finally(() => inflight.delete(key));
  inflight.set(key, p);
  p.catch(() => {});
}

export function useShop<T>(query: string | null, variables: Record<string, unknown> = {}) {
  const key = query ? keyOf(query, variables) : '';
  const [data, setData] = useState<T | undefined>(() => memory.get(key) as T | undefined);
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(!memory.has(key) && !!query);
  const alive = useRef(true);
  const run = useCallback(async (force?: boolean) => {
    if (!query) return;
    if (!force && memory.has(key) && Date.now() - (fetchedAt.get(key) ?? 0) < FRESH_MS) { setLoading(false); return; }
    if (!memory.has(key)) setLoading(true);
    setError(undefined);
    try {
      const d = (await (inflight.get(key) ?? shop<T>(query, variables))) as T;
      memory.set(key, d);
      fetchedAt.set(key, Date.now());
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
  return { data, error, loading, reload: () => run(true) };
}

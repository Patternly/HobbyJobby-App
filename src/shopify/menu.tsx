import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { brand } from '../brands';
import { shop } from './client';
import { MENU } from './queries';
import type { MenuItem } from './types';

const SNAPSHOTS: Record<string, { items: MenuItem[] }> = {
  hobbyjobby: require('../brands/menus/hobbyjobby.json'),
  'luca-s': require('../brands/menus/luca-s.json'),
};

const KEY = `menu:${brand.id}:${brand.menuHandle}`;
const Ctx = createContext<{ items: MenuItem[]; live: boolean }>({ items: [], live: false });

/**
 * The app menu IS the website menu. It is read from Shopify every time the app opens
 * (and kept for offline starts), so editing the menu in Shopify changes the app with no update.
 */
export function MenuProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState({ items: SNAPSHOTS[brand.id]?.items ?? [], live: false });
  useEffect(() => {
    let on = true;
    AsyncStorage.getItem(KEY).then((s) => { if (on && s) setState((st) => (st.live ? st : { items: JSON.parse(s), live: false })); }).catch(() => {});
    shop<{ menu: { items: MenuItem[] } | null }>(MENU, { handle: brand.menuHandle })
      .then((d) => {
        if (!on || !d.menu?.items?.length) return;
        setState({ items: d.menu.items, live: true });
        AsyncStorage.setItem(KEY, JSON.stringify(d.menu.items)).catch(() => {});
      })
      .catch(() => {});
    return () => { on = false; };
  }, []);
  return <Ctx.Provider value={state}>{children}</Ctx.Provider>;
}

export const useMenu = () => useContext(Ctx);

export function findItem(items: MenuItem[], id: string): { item: MenuItem; parent?: MenuItem } | undefined {
  for (const it of items) {
    if (it.id === id) return { item: it };
    for (const ch of it.items ?? []) {
      if (ch.id === id) return { item: ch, parent: it };
      const deep = (ch.items ?? []).find((x) => x.id === id);
      if (deep) return { item: deep, parent: ch };
    }
  }
  return undefined;
}

const SALE_WORDS = ['sale', 'outlet', 'clearance', 'black friday', 'offer'];
export const menuKind = (title: string): 'new' | 'sale' | 'black' | '' => {
  const t = title.toLowerCase();
  if (t.includes('black friday')) return 'black';
  if (t.includes('new')) return 'new';
  if (SALE_WORDS.some((w) => t.includes(w))) return 'sale';
  return '';
};

/** Thread ranges in the menu (links to a product with ?colours=all), for the Threads tab. */
export function rangeLinks(items: MenuItem[]): MenuItem[] {
  const out: MenuItem[] = [];
  const seen = new Set<string>();
  const walk = (list: MenuItem[]) => list.forEach((it) => {
    if (it.url && /colours=all|view=range/.test(it.url)) {
      const k = it.url.split('?')[0];
      if (!seen.has(k)) { seen.add(k); out.push(it); }
    }
    walk(it.items ?? []);
  });
  walk(items);
  return out;
}

import AsyncStorage from '@react-native-async-storage/async-storage';
import { brand } from '../brands';

// The website's coach chat (Luca-S Hub shop chat, public API). Aburel answers every message;
// the shop's own coach name and colour come from the hub's settings for that shop.
const HUB = 'https://app.luca-s.work/api/shopchat/public';
const KEY = `chat:${brand.id}`;

export type ChatSettings = { title: string; greeting: string; accent: string; ask_email: boolean };
export type ChatMsg = { id: number; who: 'you' | 'us'; author: string | null; text: string; at: string };
export type Saved = { chat: number; token: string; email?: string };

export class ChatError extends Error {
  constructor(msg: string, public status: number) { super(msg); }
}

async function call<T>(what: string, method: 'GET' | 'POST', params: Record<string, string | number | undefined>): Promise<T> {
  const all = { shop: brand.chatShop ?? brand.id, ...params };
  const qs = Object.entries(all).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join('&');
  const res = await fetch(method === 'GET' ? `${HUB}/${what}?${qs}` : `${HUB}/${what}`, {
    method,
    headers: method === 'POST' ? { 'content-type': 'application/json' } : undefined,
    body: method === 'POST' ? JSON.stringify(all) : undefined,
  });
  const j = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new ChatError(j.error ?? `Chat answered ${res.status}`, res.status);
  return j;
}

export const chatApi = {
  settings: () => call<{ settings: ChatSettings }>('settings', 'GET', {}).then((r) => r.settings),
  start: (email?: string) => call<{ chat: number; token: string }>('start', 'POST', { email, page: `${brand.name} app`, lang: lang() }),
  poll: (s: Saved, after: number) => call<{ messages: ChatMsg[]; status: string }>('poll', 'GET', { chat: s.chat, token: s.token, after }),
  send: (s: Saved, text: string) => call<{ message: ChatMsg }>('send', 'POST', { chat: s.chat, token: s.token, text, page: `${brand.name} app` }),
  email: (s: Saved, email: string) => call<{ ok: boolean }>('email', 'POST', { chat: s.chat, token: s.token, email }),
};

function lang() {
  try { return Intl.DateTimeFormat().resolvedOptions().locale.slice(0, 12); } catch { return undefined; }
}

export const savedChat = {
  read: async (): Promise<Saved | null> => { try { const v = await AsyncStorage.getItem(KEY); return v ? (JSON.parse(v) as Saved) : null; } catch { return null; } },
  write: (s: Saved | null) => (s ? AsyncStorage.setItem(KEY, JSON.stringify(s)) : AsyncStorage.removeItem(KEY)).catch(() => {}),
};

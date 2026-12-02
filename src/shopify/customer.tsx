import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import * as WebBrowser from 'expo-web-browser';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import { brand } from '../brands';

// Sign-in with the shop's own customer account (Shopify Customer Account API, public client with PKCE).
// Shopify shows the sign-in page, so every way to sign in that the shop has switched on appears there
// (email code, Shop, Google, Facebook) with no app update. The app only keeps the tokens, on the phone.

export type Order = { id: string; name: string; processedAt: string; total: string; status: string; url: string | null };
export type Customer = { name: string; email: string; orders: Order[] };
type Tokens = { access: string; refresh?: string; idToken?: string; expires: number };
type Endpoints = { authorize: string; token: string; logout?: string; graphql: string };
type Api = {
  /** false until the shop's sign-in key is in the build; the Account tab then opens the website instead */
  ready: boolean;
  customer: Customer | null;
  busy: boolean;
  error?: string;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  reload: () => Promise<void>;
  /** token for a signed-in checkout, or null when signed out */
  accessToken: () => Promise<string | null>;
};

const KEY = `customer.${brand.id.replace(/[^a-z0-9]/gi, '')}`;
const clientId = brand.customerClientId;
const redirect = brand.shopId ? `shop.${brand.shopId}.app://callback` : '';
const ready = !!clientId && !!redirect;

const store = {
  get: async (): Promise<Tokens | null> => {
    try { const v = Platform.OS === 'web' ? await AsyncStorage.getItem(KEY) : await SecureStore.getItemAsync(KEY); return v ? (JSON.parse(v) as Tokens) : null; } catch { return null; }
  },
  set: async (t: Tokens | null) => {
    try {
      if (Platform.OS === 'web') { if (t) await AsyncStorage.setItem(KEY, JSON.stringify(t)); else await AsyncStorage.removeItem(KEY); }
      else if (t) await SecureStore.setItemAsync(KEY, JSON.stringify(t)); else await SecureStore.deleteItemAsync(KEY);
    } catch { /* the sign-in then lasts until the app closes */ }
  },
};

let found: Promise<Endpoints> | null = null;
function endpoints(): Promise<Endpoints> {
  found ??= (async () => {
    const get = async (path: string) => { const r = await fetch(`https://${brand.shopDomain}${path}`); if (!r.ok) throw new Error(`Sign-in is not available right now (${r.status}).`); return r.json() as Promise<Record<string, string>>; };
    const [oid, api] = await Promise.all([get('/.well-known/openid-configuration'), get('/.well-known/customer-account-api')]);
    return { authorize: oid.authorization_endpoint, token: oid.token_endpoint, logout: oid.end_session_endpoint, graphql: api.graphql_api };
  })().catch((e) => { found = null; throw e; });
  return found;
}

const b64url = (s: string) => s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const random = (n: number) => b64url(btoa(String.fromCharCode(...Crypto.getRandomBytes(n))));
const form = (o: Record<string, string>) => Object.entries(o).map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&');

async function exchange(body: Record<string, string>): Promise<Tokens> {
  const e = await endpoints();
  const r = await fetch(e.token, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form({ client_id: clientId!, ...body }) });
  const j = (await r.json().catch(() => ({}))) as { access_token?: string; refresh_token?: string; id_token?: string; expires_in?: number; error_description?: string };
  if (!r.ok || !j.access_token) throw new Error(j.error_description ?? 'Could not sign in. Please try again.');
  return { access: j.access_token, refresh: j.refresh_token ?? body.refresh_token, idToken: j.id_token, expires: Date.now() + (j.expires_in ?? 3600) * 1000 };
}

const ME = `{ customer { firstName lastName emailAddress { emailAddress }
  orders(first: 20, sortKey: PROCESSED_AT, reverse: true) { nodes { id name processedAt statusPageUrl fulfillmentStatus totalPrice { amount } } } } }`;
const STATUS: Record<string, string> = { FULFILLED: 'Sent', UNFULFILLED: 'Being prepared', PARTIALLY_FULFILLED: 'Partly sent', IN_PROGRESS: 'Being prepared', ON_HOLD: 'On hold', SCHEDULED: 'Scheduled', RESTOCKED: 'Cancelled' };

const Ctx = createContext<Api | null>(null);

export function CustomerProvider({ children }: { children: ReactNode }) {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const tokens = useRef<Tokens | null>(null);

  const accessToken = useCallback(async () => {
    let t = tokens.current;
    if (!ready || !t) return null;
    if (t.expires - Date.now() < 60_000) {
      if (!t.refresh) return null;
      try { t = { ...(await exchange({ grant_type: 'refresh_token', refresh_token: t.refresh })), idToken: t.idToken }; tokens.current = t; await store.set(t); }
      catch { tokens.current = null; await store.set(null); setCustomer(null); return null; }
    }
    return t.access;
  }, []);

  const reload = useCallback(async () => {
    const token = await accessToken();
    if (!token) { setCustomer(null); return; }
    const e = await endpoints();
    const r = await fetch(e.graphql, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: token }, body: JSON.stringify({ query: ME }) });
    type Raw = { firstName: string | null; lastName: string | null; emailAddress: { emailAddress: string } | null; orders: { nodes: { id: string; name: string; processedAt: string; statusPageUrl: string | null; fulfillmentStatus: string | null; totalPrice: { amount: string } }[] } };
    const j = (await r.json().catch(() => ({}))) as { data?: { customer: Raw | null }; errors?: { message: string }[] };
    const c = j.data?.customer;
    if (!r.ok || !c) throw new Error(j.errors?.[0]?.message ?? 'Could not load your account.');
    setCustomer({
      name: [c.firstName, c.lastName].filter(Boolean).join(' '),
      email: c.emailAddress?.emailAddress ?? '',
      orders: c.orders.nodes.map((o) => ({ id: o.id, name: o.name, processedAt: o.processedAt, total: o.totalPrice.amount, status: STATUS[o.fulfillmentStatus ?? ''] ?? '', url: o.statusPageUrl })),
    });
  }, [accessToken]);

  useEffect(() => {
    if (!ready) return;
    store.get().then((t) => { if (t) { tokens.current = t; reload().catch(() => {}); } });
  }, [reload]);

  const signIn = useCallback(async () => {
    if (!ready || busy) return;
    setBusy(true); setError(undefined);
    try {
      const e = await endpoints();
      const verifier = random(48);
      const challenge = b64url(await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verifier, { encoding: Crypto.CryptoEncoding.BASE64 }));
      const state = random(16);
      const url = `${e.authorize}?${form({ client_id: clientId!, response_type: 'code', redirect_uri: redirect, scope: 'openid email customer-account-api:full', state, code_challenge: challenge, code_challenge_method: 'S256' })}`;
      const res = await WebBrowser.openAuthSessionAsync(url, redirect);
      if (res.type !== 'success') return; // closed by the customer
      const q = new URLSearchParams(res.url.split('?')[1] ?? '');
      const code = q.get('code');
      if (!code || q.get('state') !== state) throw new Error(q.get('error_description') ?? 'Could not sign in. Please try again.');
      tokens.current = await exchange({ grant_type: 'authorization_code', code, redirect_uri: redirect, code_verifier: verifier });
      await store.set(tokens.current);
      await reload();
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not sign in. Please try again.'); }
    finally { setBusy(false); }
  }, [busy, reload]);

  const signOut = useCallback(async () => {
    const t = tokens.current;
    tokens.current = null; setCustomer(null); setError(undefined);
    await store.set(null);
    // also end the session at Shopify, so the next sign-in asks who you are again
    try { const e = await endpoints(); if (e.logout && t?.idToken) await fetch(`${e.logout}?${form({ id_token_hint: t.idToken })}`); } catch { /* signed out on the phone either way */ }
  }, []);

  return <Ctx.Provider value={{ ready, customer, busy, error, signIn, signOut, reload, accessToken }}>{children}</Ctx.Provider>;
}

export function useCustomer(): Api {
  const v = useContext(Ctx);
  if (!v) throw new Error('useCustomer outside CustomerProvider');
  return v;
}

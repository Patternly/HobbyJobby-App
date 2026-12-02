// Pre-launch link audit: every link the app can open (live menu, home page, account) is mapped the way the app
// maps it and checked against the live shop. Prints one line per problem and a summary. Run from GitHub (Audit workflow).
import { readFileSync } from 'node:fs';
const domain = process.env.SHOP ?? 'hobbyjobby.co.uk';
const api = `https://${domain}/api/2025-10/graphql.json`;
const gql = async (query, variables = {}) => {
  for (let i = 0; i < 4; i++) {
    const r = await fetch(api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query, variables }) });
    if (r.status === 429 || r.status >= 500) { await new Promise((s) => setTimeout(s, 1500 * (i + 1))); continue; }
    const j = await r.json();
    if (j.errors) throw new Error(JSON.stringify(j.errors).slice(0, 300));
    return j.data;
  }
  throw new Error('shop kept refusing');
};
const WEB = [domain, 'www.' + domain];
// same rules as src/shopify/routes.ts toAppHref
function toApp(url) {
  if (!url) return null;
  let u = url.trim(); if (u === '#' || u === '') return null;
  const m = u.match(/^https?:\/\/([^/]+)(\/.*)?$/i);
  if (m) { if (!WEB.includes(m[1].toLowerCase())) return { kind: 'web', url: u }; u = m[2] || '/'; }
  u = u.replace(/^\/[a-z]{2}-[a-z]{2}(?=\/)/i, '');
  const [path, qs = ''] = u.split('?'); const params = new URLSearchParams(qs);
  if (path === '/') return null;
  let p = path.match(/^\/collections\/([^/]+)$/);
  if (p) { if (p[1] === 'all') return { kind: 'search', q: '' }; const f = [...params.entries()].filter(([k]) => k.startsWith('filter.')); return { kind: 'collection', handle: p[1], filters: f }; }
  p = path.match(/^\/(?:collections\/[^/]+\/)?products\/([^/]+)$/);
  if (p) return { kind: 'product', handle: p[1], range: params.get('colours') === 'all' || params.get('view') === 'range' };
  if (path === '/search') return { kind: 'search', q: params.get('q') ?? '' };
  if (path === '/cart') return { kind: 'tab' };
  if (path.startsWith('/account')) return { kind: 'tab' };
  return { kind: 'web', url: `https://${domain}${path}${qs ? '?' + qs : ''}` };
}
const filt = (f) => f.map(([k, raw]) => { const v = raw.replace(/\+/g, ' '); const mf = k.match(/^filter\.p\.m\.([^.]+)\.(.+)$/);
  if (mf) return { productMetafield: { namespace: mf[1], key: mf[2], value: v } };
  if (k === 'filter.p.vendor') return { productVendor: v }; if (k === 'filter.p.product_type') return { productType: v };
  if (k === 'filter.p.tag') return { tag: v }; if (k === 'filter.v.availability') return { available: v === '1' }; return null; });

const problems = []; const notes = []; let checked = 0;
const cache = new Map();
const once = (key, fn) => { if (!cache.has(key)) cache.set(key, fn()); return cache.get(key); };
async function check(where, t) {
  checked++;
  try {
    if (t.kind === 'collection') {
      const d = await once('c:' + t.handle, () => gql(`query($h:String!){ collection(handle:$h){ title products(first:3){ nodes{ id availableForSale } } } }`, { h: t.handle }));
      if (!d.collection) return problems.push(`${where} → collection "${t.handle}" does NOT exist`);
      if (!d.collection.products.nodes.length) return problems.push(`${where} → collection "${t.handle}" is EMPTY`);
      if (t.filters.length) {
        const fs = filt(t.filters);
        if (fs.includes(null)) notes.push(`${where} → filter the app cannot apply (${t.filters.map((x) => x[0]).join(', ')}): whole collection is shown`);
        const d2 = await gql(`query($h:String!,$f:[ProductFilter!]){ collection(handle:$h){ products(first:2, filters:$f){ nodes{ id } } } }`, { h: t.handle, f: fs.filter(Boolean) });
        if (!d2.collection.products.nodes.length) problems.push(`${where} → collection "${t.handle}" with filter ${t.filters.map((x) => x.join('=')).join('&')} shows NOTHING`);
      }
    } else if (t.kind === 'product') {
      const d = await once('p:' + t.handle, () => gql(`query($h:String!){ product(handle:$h){ title availableForSale } }`, { h: t.handle }));
      if (!d.product) return problems.push(`${where} → product "${t.handle}" does NOT exist`);
      if (t.range) {
        const n = await once('s:' + t.handle, async () => ((await (await fetch(`https://${domain}/products/${t.handle}?section_id=hj-shades`)).text()).match(/class="[^"]*\bhj-shade\b/g) || []).length);
        if (n < 5) problems.push(`${where} → range page "${t.handle}" lists only ${n} colours`); else notes.push(`${where} → range "${t.handle}": ${n} colours`);
      }
    } else if (t.kind === 'web') {
      const st = await once('w:' + t.url, async () => { const r = await fetch(t.url, { redirect: 'follow', headers: { 'user-agent': 'Mozilla/5.0 (iPhone) link-audit' } }); return `${r.status}${r.url.replace(/\/$/, '') !== t.url.replace(/\/$/, '') ? ' → ' + r.url : ''}`; });
      if (!st.startsWith('200')) problems.push(`${where} → page ${t.url} answers ${st}`);
      else if (/\/(password|404)|account\/login/.test(st) && !/account/.test(t.url)) problems.push(`${where} → page ${t.url} lands on ${st}`);
    } else if (t.kind === 'search') {
      const d = await gql(`query($q:String!){ search(query:$q, first:2, types:PRODUCT){ totalCount } }`, { q: t.q });
      if (t.q && !d.search.totalCount) problems.push(`${where} → search "${t.q}" finds nothing`);
    } else if (t.kind === 'vendor') {
      const d = await gql(`query($q:String!){ products(query:$q, first:2){ nodes{ id } } }`, { q: `vendor:'${t.v}'` });
      if (!d.products.nodes.length) problems.push(`${where} → brand "${t.v}" finds no products`);
    }
  } catch (e) { problems.push(`${where} → check failed: ${e.message}`); }
}

// 1. the live menu, every level
const menuHandle = process.env.MENU ?? 'main-menu-2';
const menu = (await gql(`query($h:String!){ menu(handle:$h){ items{ id title url type items{ id title url type items{ id title url type items { id } } } } } }`, { h: menuHandle })).menu;
if (!menu) problems.push(`menu "${menuHandle}" does not exist`);
let menuCount = 0; const seenTitles = new Map();
const walk = async (items, trail) => {
  for (const it of items ?? []) {
    menuCount++;
    const where = `Menu: ${[...trail, it.title.trim()].join(' › ')}`;
    const t = toApp(it.url);
    if (!t && !(it.items ?? []).length) problems.push(`${where} → goes NOWHERE (link "${it.url ?? ''}", no sub-items)`);
    if (t) await check(where, t);
    if (it.title !== it.title.trim()) notes.push(`${where} → title has extra spaces`);
    const k = trail.join('›') + '|' + it.title.trim().toLowerCase(); if (seenTitles.has(k)) notes.push(`${where} → listed twice in the same group`); seenTitles.set(k, 1);
    if ((it.items ?? []).some((x) => (x.items ?? []).some((y) => (y.items ?? []).length))) notes.push(`${where} → has a 4th menu level the app does not show`);
    await walk(it.items, [...trail, it.title.trim()]);
  }
};
await walk(menu?.items, []);

// 2. links written in the app itself (home page, account)
const cfg = readFileSync(new URL('../src/brands/hobbyjobby.ts', import.meta.url), 'utf8');
const own = new Set();
for (const m of cfg.matchAll(/\/collection\/([a-z0-9-]+)/g)) own.add('c:' + m[1]);
for (const m of cfg.matchAll(/collection: '([a-z0-9-]+)'/g)) own.add('c:' + m[1]);
for (const m of cfg.matchAll(/collections: \[([^\]]+)\]/g)) for (const h of m[1].matchAll(/'([a-z0-9-]+)'/g)) own.add('c:' + h[1]);
for (const m of cfg.matchAll(/\/web\?url=([^'"]+)/g)) own.add('w:' + m[1]);
for (const m of cfg.matchAll(/vendor=([^'"&]+)/g)) own.add('v:' + decodeURIComponent(m[1]));
for (const p of ['/account', '/account/login', '/pages/help-center', '/blogs/cross-stitch-embroidery', '/policies/refund-policy']) own.add('w:' + p);
own.add('w:https://patternly.app');
for (const o of own) {
  const [k, v] = [o[0], o.slice(2)];
  if (k === 'c') await check(`App home: collection ${v}`, { kind: 'collection', handle: v, filters: [] });
  if (k === 'w') await check(`App link: ${v}`, { kind: 'web', url: /^https?:/.test(v) ? v : `https://${domain}${v}` });
  if (k === 'v') await check(`App home: brand ${v}`, { kind: 'vendor', v });
}
// "New in" rail must have buyable products
{
  const d = await gql(`{ collection(handle:"new-arrivals"){ products(first:14, sortKey:CREATED, reverse:true){ nodes{ availableForSale featuredImage{ url } } } } }`);
  const n = d.collection?.products.nodes ?? [];
  notes.push(`Home "New in" rail: ${n.filter((x) => x.availableForSale).length} of ${n.length} newest are in stock, ${n.filter((x) => !x.featuredImage).length} without picture`);
}
console.log(`\nMENU ITEMS: ${menuCount} · LINKS CHECKED: ${checked}`);
console.log(`\nPROBLEMS (${problems.length}):`); for (const p of problems) console.log('  ✗ ' + p);
console.log(`\nNOTES (${notes.length}):`); for (const n of notes) console.log('  · ' + n);

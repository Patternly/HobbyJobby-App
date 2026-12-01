// Runs the app's Storefront queries against the live shop (tokenless unless STOREFRONT_TOKEN is set) and prints what fails.
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../src/shopify/queries.ts', import.meta.url), 'utf8');
const consts = {}; const re = /(?:export )?const (\w+) = `([\s\S]*?)`;/g; let m;
while ((m = re.exec(src))) consts[m[1]] = m[2];
const fill = (s) => s.replace(/\$\{(\w+)\}/g, (_, k) => consts[k] ?? '');
const domain = process.env.SHOP ?? 'hobbyjobby.co.uk';
const url = `https://${domain}/api/2025-10/graphql.json`;
async function run(name, vars) {
  const headers = { 'Content-Type': 'application/json' };
  if (process.env.STOREFRONT_TOKEN) headers['X-Shopify-Storefront-Access-Token'] = process.env.STOREFRONT_TOKEN;
  const r = await fetch(url, { method: 'POST', headers, body: JSON.stringify({ query: fill(consts[name]), variables: vars }) });
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = null; }
  console.log(`\n== ${name} → HTTP ${r.status}`);
  if (!j) return console.log(t.slice(0, 400));
  if (j.errors) console.log('ERRORS:', JSON.stringify(j.errors).slice(0, 1200));
  console.log('data:', String(JSON.stringify(j.data)).slice(0, 600));
  return j.data;
}
const col = await run('COLLECTION', { handle: 'needlecrafts-kits', first: 4 });
const h = col?.collection?.products?.nodes?.[0]?.handle ?? 'dmc-stranded-cotton';
await run('PRODUCT', { handle: h });
await run('MENU', { handle: 'main-menu-2' });
await run('SEARCH', { q: 'DMC 310', first: 4 });
await run('CART_CREATE', { lines: [] });
const s = await run('SEARCH', { q: 'DMC stranded cotton', first: 2 });
const th = s?.search?.nodes?.[0]?.handle;
if (th) {
  const p = await run('PRODUCT', { handle: th });
  const r = await fetch(`https://${domain}/products/${th}?section_id=hj-shades`);
  const html = await r.text();
  console.log(`\n== theme shades for ${th} → HTTP ${r.status}, ${(html.match(/class="hj-shade/g) || []).length} shade tiles`);
}
// Chat tab: the hub's public coach chat for this shop
{
  const key = process.env.CHAT_SHOP ?? 'hobbyjobby';
  const r = await fetch(`https://app.luca-s.work/api/shopchat/public/settings?shop=${key}`);
  console.log(`\n== chat settings for ${key} → HTTP ${r.status}`, (await r.text()).slice(0, 400));
}
// Home pictures: collection images for the hero and "Pick a craft" tiles, and whether a sized copy loads
{
  const handles = (process.env.IMG_HANDLES ?? 'embroidery-threads,crochet-and-knitting-1,needlecrafts-kits,fabric-canvas,hoops-frames,storage-organizers,accessories-1').split(',');
  const q = `query { ${handles.map((h, i) => `c${i}: collection(handle: ${JSON.stringify(h)}) { handle image { url } products(first: 1, sortKey: BEST_SELLING) { nodes { featuredImage { url } } } }`).join(' ')} }`;
  const d = (await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: q }) }).then((r) => r.json())).data ?? {};
  for (const h of handles) {
    const n = Object.values(d).find((x) => x?.handle === h);
    const u = n?.image?.url ?? n?.products?.nodes?.[0]?.featuredImage?.url;
    let st = 'no image';
    if (u) { const r = await fetch(u + (u.includes('?') ? '&' : '?') + 'width=600'); st = `image ${r.status} ${r.headers.get('content-type')}`; }
    console.log(`collection ${h}: ${n ? 'found' : 'NOT FOUND'} · ${n?.image ? 'own picture' : 'product picture'} · ${st}`);
  }
  const all = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: '{ collections(first: 250) { nodes { handle title image { url } } } }' }) }).then((r) => r.json());
  console.log('all collections:', (all.data?.collections?.nodes ?? []).map((c) => `${c.handle}${c.image ? '' : '(no img)'}`).join(', ').slice(0, 6000));
}

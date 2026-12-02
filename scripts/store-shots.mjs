// Store screenshots (App Store 1290x2796, Google Play 1290x2580) from the web build with live shop data. Run from the Audit workflow.
import { chromium } from 'playwright';
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
const base = process.env.BASE ?? 'http://localhost:8123';
const out = 'shots'; mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--disable-web-security'] });
const firstProduct = (p) => async () => { await p.locator('[role=link]').filter({ hasText: '£' }).first().click(); await p.waitForTimeout(4000); };
for (const [store, height] of [['appstore', 932], ['play', 860]]) {
  const ctx = await b.newContext({ viewport: { width: 430, height }, deviceScaleFactor: 3, colorScheme: 'light', userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1' });
  const p = await ctx.newPage();
  const shot = async (name, path, { wait = 4000, act } = {}) => {
    await p.goto(base + path, { waitUntil: 'networkidle' }).catch(() => {});
    await p.waitForTimeout(wait);
    if (act) { try { await act(); } catch (e) { console.log(`${store} ${name}: ${e.message.slice(0, 160)}`); } await p.waitForTimeout(2500); }
    await p.screenshot({ path: `${out}/${store}-${name}.jpg`, type: 'jpeg', quality: 88 });
  };
  await shot('1-home', '/');
  await shot('2-kit', '/collection/needlecrafts-kits', { act: firstProduct(p) });
  await shot('3-colours', '/product/dmc-stranded-cotton-dmc-ecru?range=1', { wait: 9000, act: async () => { const t = p.locator('[role=button][aria-label*="DMC"], [role=button][aria-label*="Stranded"]'); for (const i of [3, 7, 12, 16]) await t.nth(i).click(); } });
  await shot('4-yarn', '/collection/crochet-and-knitting-1', { act: firstProduct(p) });
  await shot('5-basket', '/collection/needlecrafts-kits', { act: async () => { await firstProduct(p)(); await p.getByText('Add to basket').last().click(); await p.waitForTimeout(2500); await p.getByText('View basket').click(); } });
  await shot('6-chat', '/chat');
  await ctx.close();
}
await b.close();
for (const f of readdirSync(out).sort()) {
  const b64 = readFileSync(`${out}/${f}`).toString('base64');
  for (let i = 0; i < b64.length; i += 60000) console.log(`IMG ${f} ${String(i / 60000).padStart(3, '0')} ${b64.slice(i, i + 60000)}`);
}

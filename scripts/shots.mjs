// Screenshots of every screen from the web build with LIVE shop data (day + night). Run from GitHub (Audit workflow).
import { chromium } from 'playwright';
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
const base = process.env.BASE ?? 'http://localhost:8123';
const out = process.env.OUT ?? 'shots'; mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--disable-web-security'] });
const log = [];
for (const scheme of ['light', 'dark']) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, colorScheme: scheme, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1' });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push('pageerror ' + e.message));
  p.on('console', (m) => { if (m.type() === 'error') errs.push('console ' + m.text().slice(0, 200)); });
  p.on('requestfailed', (r) => errs.push('failed ' + r.url().slice(0, 140)));
  p.on('response', (r) => { if (r.status() >= 400) errs.push(`${r.status()} ${r.url().slice(0, 140)}`); });
  const shot = async (name, path, { tall = 844, wait = 3500, act } = {}) => {
    errs.length = 0;
    await p.setViewportSize({ width: 390, height: tall });
    await p.goto(base + path, { waitUntil: 'networkidle' }).catch(() => {});
    await p.waitForTimeout(wait);
    if (act) { try { await act(); } catch (e) { errs.push('act ' + e.message.slice(0, 160)); } await p.waitForTimeout(2500); }
    const blank = await p.evaluate(() => [...document.images].filter((i) => i.complete && i.naturalWidth === 0).length);
    await p.screenshot({ path: `${out}/${scheme}-${name}.jpg`, type: 'jpeg', quality: 50 });
    log.push(`${scheme} ${name} (${path}) broken-images=${blank}${errs.length ? ' · ' + [...new Set(errs)].slice(0, 6).join(' | ') : ''}`);
  };
  await shot('01-home', '/', { tall: 3300 });
  await shot('02-menu', '/shop', { tall: 1500 });
  await shot('03-menu-level', '/shop', { act: async () => { await p.getByText('Cross Stitch Kits', { exact: false }).first().click(); }, tall: 1500 });
  await shot('04-collection-kits', '/collection/needlecrafts-kits', { tall: 1700 });
  await shot('05-collection-threads', '/collection/embroidery-threads', { tall: 1700 });
  await shot('06-collection-yarn', '/collection/crochet-and-knitting-1', { tall: 1700 });
  await shot('07-collection-filters', '/collection/needlecrafts-kits', { act: async () => { await p.getByText('Filters').first().click(); } });
  await shot('08-kit-product', '/collection/needlecrafts-kits', { tall: 2600, wait: 3000, act: async () => { await p.locator('[role=link]').filter({ hasText: '£' }).first().click(); await p.waitForTimeout(3000); } });
  await shot('09-kit-added', '/collection/needlecrafts-kits', { wait: 3000, act: async () => { await p.locator('[role=link]').filter({ hasText: '£' }).first().click(); await p.waitForTimeout(3000); await p.getByText('Add to basket').last().click(); } });
  await shot('10-basket', '/basket', {});
  await shot('11-threads', '/threads', {});
  await shot('12-range-dmc', '/threads', { tall: 1400, wait: 2500, act: async () => { await p.getByText('DMC', { exact: false }).first().click(); await p.waitForTimeout(6000); } });
  await shot('13-range-picked', '/threads', { wait: 2500, act: async () => { await p.getByText('Anchor', { exact: false }).first().click(); await p.waitForTimeout(7000); const t = p.locator('[role=button][aria-label*="Anchor"], [role=button][aria-label*="Stranded"]'); for (let i = 0; i < 4; i++) await t.nth(i).click(); await p.waitForTimeout(600); await p.getByText('See picked colours').click(); } });
  await shot('14-yarn-product', '/collection/crochet-and-knitting-1', { tall: 2600, wait: 3000, act: async () => { await p.locator('[role=link]').filter({ hasText: '£' }).first().click(); await p.waitForTimeout(3000); } });
  await shot('15-fabric-product', '/collection/fabric-canvas', { tall: 2600, wait: 3000, act: async () => { await p.locator('[role=link]').filter({ hasText: '£' }).first().click(); await p.waitForTimeout(3000); } });
  await shot('16-search', '/search?q=dmc%20310', { tall: 1400 });
  await shot('17-brand', '/search?vendor=Luca-S', { tall: 1400 });
  await shot('18-account', '/account', {});
  await shot('19-chat', '/chat', {});
  await shot('20-hoops', '/collection/hoops-frames', { tall: 1400 });
  await shot('21-new-in', '/collection/new-arrivals', { tall: 1400 });
  await shot('22-missing-product', '/product/this-does-not-exist', {});
  await shot('23-missing-collection', '/collection/this-does-not-exist', {});
  await ctx.close();
}
await b.close();
console.log(log.join('\n'));

// The artifact store cannot be reached from the build sandbox, so the pictures are also written to the log.
if (process.env.LOG_IMAGES !== '0') for (const f of readdirSync(out).sort()) {
  const b64 = readFileSync(`${out}/${f}`).toString('base64');
  for (let i = 0; i < b64.length; i += 60000) console.log(`IMG ${f} ${String(i / 60000).padStart(3, '0')} ${b64.slice(i, i + 60000)}`);
}

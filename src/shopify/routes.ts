import { brand } from '../brands';

/**
 * Turns a website link from the Shopify menu into an app screen, so every menu item works
 * without per-collection setup. Returns null for group headings ("#").
 */
export function toAppHref(url: string | null | undefined): string | null {
  if (!url) return null;
  let u = url.trim();
  if (u === '#' || u === '') return null;
  // website links written in full (https://www.hobbyjobby.co.uk/...) become paths
  const m = u.match(/^https?:\/\/([^/]+)(\/.*)?$/i);
  if (m) {
    if (!brand.webDomains.includes(m[1].toLowerCase())) return `/web?url=${encodeURIComponent(u)}`;
    u = m[2] || '/';
  }
  u = u.replace(/^\/[a-z]{2}-[a-z]{2}(?=\/)/i, ''); // market prefixes like /fr-fr
  const [path, qs = ''] = u.split('?');
  const params = new URLSearchParams(qs);
  const override = brand.routeOverrides?.[path];
  if (override) return override;
  if (path === '/') return null; // Luca-S uses "/" (Home page link) on menu parents that are only groups
  let p = path.match(/^\/collections\/([^/]+)$/);
  if (p) {
    if (p[1] === 'all') return '/search?q=';
    const f = [...params.entries()].filter(([k]) => k.startsWith('filter.'));
    return f.length ? `/collection/${p[1]}?f=${encodeURIComponent(f.map(([k, v]) => `${k}=${v}`).join('&'))}` : `/collection/${p[1]}`;
  }
  p = path.match(/^\/(?:collections\/[^/]+\/)?products\/([^/]+)$/);
  if (p) {
    const range = params.get('colours') === 'all' || params.get('view') === 'range';
    return `/product/${p[1]}${range ? '?range=1' : ''}`;
  }
  if (path === '/search') return `/search?q=${encodeURIComponent(params.get('q') ?? '')}`;
  if (path === '/cart') return '/basket';
  if (path.startsWith('/account')) return '/account';
  // pages, blogs, articles and anything else open the website inside the app
  return `/web?url=${encodeURIComponent(path + (qs ? `?${qs}` : ''))}`;
}

/**
 * Website collection filter links (?filter.p.m.custom.count=14+Count) as Storefront filters.
 * Only metafield, vendor, type, tag and availability filters can be expressed this way.
 */
export function webFiltersToStorefront(f: string | undefined): object[] {
  if (!f) return [];
  const out: object[] = [];
  for (const part of decodeURIComponent(f).split('&')) {
    const [k, raw] = part.split('=');
    const v = (raw ?? '').replace(/\+/g, ' ');
    const mf = k.match(/^filter\.p\.m\.([^.]+)\.(.+)$/);
    if (mf) out.push({ productMetafield: { namespace: mf[1], key: mf[2], value: v } });
    else if (k === 'filter.p.vendor') out.push({ productVendor: v });
    else if (k === 'filter.p.product_type') out.push({ productType: v });
    else if (k === 'filter.p.tag') out.push({ tag: v });
    else if (k === 'filter.v.availability') out.push({ available: v === '1' });
  }
  return out;
}

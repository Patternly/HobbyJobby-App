import { brand } from '../brands';
import { shop } from './client';
import type { Product, Shade } from './types';

const gid = (id: string) => (id.startsWith('gid://') ? id : `gid://shopify/ProductVariant/${id}`);
const attr = (tag: string, name: string) => {
  const m = tag.match(new RegExp(`\\sdata-${name}="([^"]*)"`));
  return m ? m[1].replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'") : undefined;
};
const abs = (u?: string) => (u && u.startsWith('//') ? `https:${u}` : u);

/**
 * Every colour of a range. First choice is the theme's own colour list (the same data the
 * website picker uses, so labels and sold-out states always match); then the hub.swatch_group
 * metafield; last, the product's own variants.
 */
const cache = new Map<string, Promise<Shade[]>>();

/** Cached per product for the session; a failed load is forgotten so the next visit tries again. */
export function loadShades(p: Product): Promise<Shade[]> {
  let hit = cache.get(p.handle);
  if (!hit) {
    hit = readShades(p);
    cache.set(p.handle, hit);
    hit.catch(() => cache.delete(p.handle));
  }
  return hit;
}

async function readShades(p: Product): Promise<Shade[]> {
  if (brand.shadeSection) {
    try {
      const res = await fetch(`https://${brand.shopDomain}/products/${p.handle}?section_id=${brand.shadeSection}`);
      if (res.ok) {
        const html = await res.text();
        const tags = html.match(/<div class="[^"]*\bhj-shade\b[^"]*"[^>]*>/g) ?? [];
        const out = tags.map((t) => ({
          variantId: gid(attr(t, 'id') ?? ''),
          label: attr(t, 'label') ?? '',
          name: attr(t, 'name') ?? '',
          price: Number(attr(t, 'price') ?? 0) / 100,
          available: attr(t, 'avail') === '1',
          image: abs(attr(t, 'img')),
          tiny: abs(attr(t, 'tiny')),
        })).filter((s) => s.variantId.length > 30);
        if (out.length > 1 || (out.length === 1 && p.variants.nodes.length > 1)) return out;
      }
    } catch {
      // fall through to the metafield
    }
  }
  const fields = p.swatchGroup?.reference?.fields ?? [];
  const fromGroup: Shade[] = [];
  for (const f of fields) {
    if (!/^products_\d+$/.test(f.key)) continue;
    for (const sp of f.references?.nodes ?? []) {
      if (sp.variants.nodes.length > 1) {
        for (const v of sp.variants.nodes) fromGroup.push({ variantId: v.id, label: v.title, name: `${sp.title} ${v.title}`, price: Number(v.price.amount), available: v.availableForSale, image: v.image?.url ?? sp.featuredImage?.url });
      } else if (sp.variants.nodes[0]) {
        const v = sp.variants.nodes[0];
        fromGroup.push({ variantId: v.id, label: v.sku || sp.title, name: sp.title, price: Number(v.price.amount), available: sp.availableForSale, image: sp.featuredImage?.url });
      }
    }
  }
  if (fromGroup.length) return fromGroup;
  // A thread that is one colour per product, on a store page the theme cannot list (sold out and hidden, or no
  // colour group yet): every product of the same brand and type is the range. Keeps the wall full either way.
  if (p.variants.nodes.length <= 1 && p.vendor && p.productType) {
    try {
      const all = await sameRange(p);
      if (all.length > 1) return all;
    } catch {
      // fall through to the product's own variants
    }
  }
  return p.variants.nodes.map((v) => ({ variantId: v.id, label: v.title, name: `${p.title} ${v.title}`, price: Number(v.price.amount), available: v.availableForSale, image: v.image?.url }));
}

/** Short shade number for a label like "DMC 310" or "Stranded Cotton Color 1". */
export const shadeNumber = (label: string) => label.replace(/^(dmc|anchor|luca-s|madeira)[\s-]+/i, '').replace(/^.*\bcolou?r\s+/i, '').trim();

const RANGE = `
query Range($q: String!, $after: String) {
  products(query: $q, first: 250, after: $after, sortKey: TITLE) {
    pageInfo { hasNextPage endCursor }
    nodes { title vendor productType availableForSale featuredImage { url } variants(first: 1) { nodes { id sku price { amount } } } }
  }
}`;
type RangeData = { products: { pageInfo: { hasNextPage: boolean; endCursor: string | null }; nodes: { title: string; vendor: string; productType: string; availableForSale: boolean; featuredImage: { url: string } | null; variants: { nodes: { id: string; sku: string | null; price: { amount: string } }[] } }[] } };

async function sameRange(p: Product): Promise<Shade[]> {
  const out: Shade[] = [];
  const q = `vendor:"${p.vendor.replace(/"/g, '')}" AND product_type:"${p.productType.replace(/"/g, '')}"`;
  let after: string | null = null;
  for (let page = 0; page < 6; page++) {
    const d: RangeData = await shop<RangeData>(RANGE, { q, after });
    for (const n of d.products.nodes) {
      const v = n.variants.nodes[0];
      if (!v || n.vendor !== p.vendor || n.productType !== p.productType) continue;
      const label = n.title.includes(' - ') ? n.title.slice(n.title.lastIndexOf(' - ') + 3) : n.title;
      out.push({ variantId: v.id, label, name: n.title, price: Number(v.price.amount), available: n.availableForSale, image: n.featuredImage?.url });
    }
    if (!d.products.pageInfo.hasNextPage) break;
    after = d.products.pageInfo.endCursor;
  }
  // numbers in number order, lettered shades (B5200, ECRU) after them
  const num = (s: Shade) => { const m = shadeNumber(s.label).match(/^\d+/); return m ? Number(m[0]) : Number.MAX_SAFE_INTEGER; };
  return out.sort((a, b) => num(a) - num(b) || a.label.localeCompare(b.label));
}

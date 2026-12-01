import { brand } from '../brands';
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
        if (out.length) return out;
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
  return p.variants.nodes.map((v) => ({ variantId: v.id, label: v.title, name: `${p.title} ${v.title}`, price: Number(v.price.amount), available: v.availableForSale, image: v.image?.url }));
}

/** Short shade number for a label like "DMC 310" or "Stranded Cotton Color 1". */
export const shadeNumber = (label: string) => label.replace(/^(dmc|anchor|luca-s|madeira)[\s-]+/i, '').replace(/^.*\bcolou?r\s+/i, '').trim();

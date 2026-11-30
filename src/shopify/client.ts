import { brand } from '../brands';

// Storefront API (https://shopify.dev/docs/api/storefront). Works with the shop's public
// Storefront token; without one, Shopify's tokenless access still covers products,
// collections, search and cart (the menu then comes from the bundled snapshot).
export const API_VERSION = '2025-10';

export class ShopError extends Error {}

export async function shop<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', Accept: 'application/json' };
  if (brand.storefrontToken) headers['X-Shopify-Storefront-Access-Token'] = brand.storefrontToken;
  const res = await fetch(`https://${brand.shopDomain}/api/${API_VERSION}/graphql.json`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) throw new ShopError(`Shop answered ${res.status}`);
  const json = (await res.json()) as { data?: T; errors?: { message: string }[] };
  if (json.errors?.length) throw new ShopError(json.errors.map((e) => e.message).join('; '));
  if (!json.data) throw new ShopError('Shop sent no data');
  return json.data;
}

export const money = (n: number | string) => `£${Number(n).toFixed(2)}`;

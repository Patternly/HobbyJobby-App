import { ColorScheme, ShopifyCheckoutSheet } from '@shopify/checkout-sheet-kit';
import * as WebBrowser from 'expo-web-browser';

/**
 * In-app checkout: Shopify's Checkout Sheet Kit slides the shop's own checkout up over the basket
 * (same payments, discount codes, Shop Pay and Apple Pay as the website) and tells the app when the
 * order is paid. If the sheet cannot open, the checkout page opens in a browser window instead.
 */
let kit: ShopifyCheckoutSheet | null = null;
try {
  kit = new ShopifyCheckoutSheet({ colorScheme: ColorScheme.automatic, preloading: true });
} catch {
  kit = null;
}

let warm = '';
/** Starts loading the checkout while the customer is still looking at the basket. */
export function preloadCheckout(url: string) {
  if (!kit || !url) return;
  try {
    if (warm) kit.invalidate(); // the basket changed: the page loaded before is out of date
    kit.preload(url);
    warm = url;
  } catch {
    // preloading is only a head start
  }
}

export async function openCheckout(url: string, onPaid: () => void) {
  if (!kit) { await WebBrowser.openBrowserAsync(url); return; }
  const subs: { remove: () => void }[] = [];
  const done = () => { subs.forEach((s) => s.remove()); subs.length = 0; };
  try {
    const a = kit.addEventListener('completed', () => { warm = ''; onPaid(); });
    const b = kit.addEventListener('close', done);
    const c = kit.addEventListener('error', () => { done(); try { kit?.dismiss(); } catch { /* already closed */ } WebBrowser.openBrowserAsync(url).catch(() => {}); });
    for (const s of [a, b, c]) if (s) subs.push(s);
    kit.present(url);
  } catch {
    done();
    await WebBrowser.openBrowserAsync(url);
  }
}

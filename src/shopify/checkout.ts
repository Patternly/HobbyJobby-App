import * as WebBrowser from 'expo-web-browser';

// Web build (used for screenshots and checks): the shop's checkout page in a browser window.
// Phones use checkout.native.ts, Shopify's in-app checkout sheet.
export function preloadCheckout(_url: string) {}

export async function openCheckout(url: string, _onPaid: () => void) {
  await WebBrowser.openBrowserAsync(url);
}

import type { ExpoConfig } from 'expo/config';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { existsSync } = require('fs') as { existsSync: (p: string) => boolean };

// One codebase, one app per shop. Build with EXPO_PUBLIC_BRAND=hobbyjobby or EXPO_PUBLIC_BRAND=luca-s.
const BRAND = process.env.EXPO_PUBLIC_BRAND ?? 'hobbyjobby';
const APPS: Record<string, { name: string; slug: string; id: string; bg: string; darkBg?: string }> = {
  hobbyjobby: { name: 'HobbyJobby', slug: 'hobbyjobby', id: 'com.hobbyjobby.shop', bg: '#FFF8EA', darkBg: '#2B2118' },
  'luca-s': { name: 'Luca-S', slug: 'luca-s', id: 'com.lucas.shop', bg: '#fbf8f3' },
};
const a = APPS[BRAND] ?? APPS.hobbyjobby;
// Icons per shop: assets/brands/<brand>/, falling back to assets/.
const art = (f: string) => (existsSync(`./assets/brands/${BRAND}/${f}`) ? `./assets/brands/${BRAND}/${f}` : `./assets/${f}`);

// Sign-in comes back to the app on shop.<shop id>.app://callback (Shopify's rule for mobile clients).
const SHOP_ID = process.env[`EXPO_PUBLIC_${BRAND.toUpperCase().replace(/-/g, '')}_SHOP_ID`] || (BRAND === 'hobbyjobby' ? '60710191338' : undefined);

const config: ExpoConfig = {
  name: a.name,
  slug: a.slug,
  scheme: SHOP_ID ? [a.slug, `shop.${SHOP_ID}.app`] : a.slug,
  version: '1.0',
  orientation: 'portrait',
  icon: art('icon.png'),
  userInterfaceStyle: 'automatic',
  // BUILD_NUMBER is set by the GitHub build (100 + run number), so every upload gets a new number.
  ios: {
    supportsTablet: false, // phone app; Apple then asks for phone screenshots only
    bundleIdentifier: a.id,
    buildNumber: process.env.BUILD_NUMBER ?? '1',
    infoPlist: { ITSAppUsesNonExemptEncryption: false },
  },
  android: {
    package: a.id.replace(/-/g, ''),
    versionCode: Number(process.env.BUILD_NUMBER ?? 1),
    adaptiveIcon: { backgroundColor: a.bg, foregroundImage: art('android-icon-foreground.png'), backgroundImage: art('android-icon-background.png'), monochromeImage: art('android-icon-monochrome.png') },
  },
  web: { favicon: art('favicon.png') },
  plugins: [
    'expo-router', 'expo-font', 'expo-web-browser', 'expo-image', 'expo-secure-store',
    ['expo-splash-screen', { image: art('splash-icon.png'), imageWidth: 200, resizeMode: 'contain', backgroundColor: a.bg, dark: { backgroundColor: a.darkBg ?? '#0e0e10' } }],
  ],
  experiments: { typedRoutes: false },
};

export default config;

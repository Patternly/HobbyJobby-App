// One app, several shops. Everything that differs between Luca-S and HobbyJobby lives in a Brand.

export type Palette = {
  page: string; // screen background
  cream: string; // header, menus, sheets
  ink: string; // text, dark buttons
  accent: string; // main button ("Add to basket")
  accentInk: string; // text on the main button
  sale: string; // sale prices and sale cards
  soft: string; // small labels
  mid: string; // body copy
  line: string; // borders
  tint: string; // soft tiles
  green: string; // "In stock"
  card: string; // cards
  bar: string; // translucent tab bar
};

/** Product layouts the app can show. A brand decides which one a product gets. */
export type ProductLayout = 'kit' | 'range' | 'colours' | 'fabric' | 'plain';

export type HomeSection =
  | { type: 'hero'; title: string; collections: string[] } // photo collage from the collections' own images
  | { type: 'chips' } // pills built from the live menu
  | { type: 'crafts'; title: string; items: { label: string; emblem: string; href: string }[] } // drawn emblems, never photos
  | { type: 'banner'; menuMatch: string; subtitle: string } // shows only while a menu link containing menuMatch exists (e.g. Black Friday)
  | { type: 'rail'; title: string; collection: string }
  | { type: 'promises' }
  | { type: 'tiles'; title: string; items: { label: string; collection: string; wide?: boolean }[] }
  | { type: 'patternly'; title: string }
  | { type: 'brands'; title: string; items: { label: string; href: string }[] };

export type Brand = {
  id: 'hobbyjobby' | 'luca-s';
  name: string;
  /** myshopify domain or primary domain, used for the Storefront API */
  shopDomain: string;
  /** public website, used to turn menu links into app routes */
  webDomains: string[];
  /** Storefront API public access token. Comes from the build environment, never from the repo. */
  storefrontToken?: string;
  /** Customer Account API client id (Headless channel, public mobile client) and the shop's numeric id.
   *  With both set, customers sign in inside the app; without them the Account tab opens the website. */
  customerClientId?: string;
  shopId?: string;
  /** Shopify menu shown in the Shop tab; read live, so website menu edits show up in the app */
  menuHandle: string;
  freeDeliveryAt: number; // GBP
  currency: 'GBP';
  fonts: { display: string; displayBold: string; body: string; bodyBold: string; bodyHeavy: string };
  day: Palette;
  night: Palette;
  /** tints for menu cards, cycled like the website phone menu */
  menuTints: [string, string][];
  promises: string[];
  home: HomeSection[];
  /** links the app should open somewhere other than the obvious screen */
  routeOverrides?: Record<string, string>;
  /** Patternly card: shown only on products where this returns true */
  showPatternly?: (p: { productType: string; title: string; tags: string[] }) => boolean;
  /** chooses the product page layout; falls back to the shared rules in shopify/layout.ts */
  chooseLayout?: (p: import('../shopify/types').Product) => ProductLayout | undefined;
  /** Short product name for cards and the product page (Luca-S kits: the quoted kit name, like the website). */
  displayTitle?: (p: { title: string; productType: string }) => string;
  /** Threads tab cards. Without it, the tab lists menu links ending ?colours=all / ?view=range (HobbyJobby). */
  threadRanges?: { title: string; hint?: string; href: string }[];
  /** colours of the big "New" menu card: [background, title, subtitle]; defaults to HobbyJobby's ink + sun yellow */
  newCard?: { day: [string, string, string]; night: [string, string, string] };
  /** Help page of the website for the Account tab (HobbyJobby's Help Center lives at /pages/contact) */
  helpPage?: string;
  /** Shop key on the Luca-S Hub for the Chat tab (the same coach chat as the website bubble) */
  chatShop?: string;
  /** URL of the theme section that lists a colour range (HobbyJobby: ?section_id=hj-shades) */
  shadeSection?: string;
};

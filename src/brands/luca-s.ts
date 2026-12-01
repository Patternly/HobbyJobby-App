import type { Brand } from './types';

// Luca-S (luca-s.com). Tokens from Patternly/Luca-S-Theme assets/ls-theme.css (branch dawn-luca-s, the live theme):
// :root for day, html[data-theme="dark"] for night. Font Inter Tight everywhere, like the website.
const lucas: Brand = {
  id: 'luca-s',
  name: 'Luca-S',
  shopDomain: 'luca-s-quality-for-everyone.myshopify.com',
  webDomains: ['luca-s.com', 'www.luca-s.com', 'luca-s-quality-for-everyone.myshopify.com'],
  // Public Storefront token (made for apps and web pages, read-only shop data; the same one this repo's index.html uses).
  storefrontToken: process.env.EXPO_PUBLIC_LUCAS_STOREFRONT_TOKEN ?? '73ff98e1efe2b6eb6c78c1cfdc6b5905',
  chatShop: 'luca-s',
  menuHandle: 'main-menu',
  freeDeliveryAt: 0, // website theme setting ls_free_delivery is 0 (bar hidden); set the amount here when the shop has one
  currency: 'GBP',
  fonts: {
    display: 'InterTight_800ExtraBold',
    displayBold: 'InterTight_800ExtraBold',
    body: 'InterTight_400Regular',
    bodyBold: 'InterTight_600SemiBold',
    bodyHeavy: 'InterTight_700Bold',
  },
  day: {
    page: '#fbf8f3', cream: '#f3ede3', ink: '#1c1a17', accent: '#c8243c', accentInk: '#ffffff', sale: '#c8243c',
    soft: '#6d675e', mid: '#4a453e', line: 'rgba(28,26,23,0.10)', tint: '#efe6d8', green: '#2f7d4f', card: '#ffffff',
    bar: 'rgba(255,255,255,0.92)',
  },
  night: {
    page: '#0e0e10', cream: '#17171a', ink: '#f1ede6', accent: '#d8314a', accentInk: '#ffffff', sale: '#d8314a',
    soft: '#a39d93', mid: '#cfc9bf', line: 'rgba(255,255,255,0.09)', tint: '#232327', green: '#5cc489', card: '#1b1b1f',
    bar: 'rgba(27,27,31,0.92)',
  },
  newCard: { day: ['#1c1a17', '#fbf8f3', '#cfc9bf'], night: ['#f1ede6', '#0e0e10', '#4a453e'] },
  menuTints: [['#efe6d8', '#c8243c'], ['#e9e1d3', '#1c1a17']],
  promises: [], // no delivery or returns claims until Cristian gives them (the website shows none)
  home: [
    { type: 'chips' },
    { type: 'hero', title: 'New kits.\nJust in.', collections: ['new-arrivals-1', 'cross-stitch-kits-1', 'luca-s-stranded-cotton'] },
    { type: 'banner', menuMatch: 'black friday', subtitle: 'Best prices now' },
    { type: 'rail', title: 'New kits', collection: 'new-arrivals-1' },
    {
      type: 'tiles', title: 'Shop by category', items: [
        { label: 'Cross Stitch Kits', collection: 'cross-stitch-kits-1', wide: true },
        { label: 'Gold', collection: 'a-gold-collection' },
        { label: 'Petit Point', collection: 'petit-point-kits-1' },
        { label: 'Stranded Cotton', collection: 'embroidery-floss' },
        { label: 'Luca-S Yarns', collection: 'yarn' },
        { label: 'Hoops', collection: 'a-embroidery-hoops' },
        { label: 'Stands & Frames', collection: 'stands-and-frames' },
      ],
    },
    { type: 'rail', title: 'Best sellers', collection: 'best-sellers-1' },
    { type: 'patternly', title: 'Photo to pattern.' },
  ],
  // The website opens the Luca-S thread range as one general page with every shade (product.range template).
  routeOverrides: { '/collections/luca-s-stranded-cotton': '/product/stranded-cotton-luca-s-20?range=1' },
  threadRanges: [
    { title: 'Luca-S Stranded Cotton', hint: '511 shades', href: '/product/stranded-cotton-luca-s-20?range=1' },
    { title: 'Anchor Stranded Cotton', hint: 'All colours', href: '/collection/anchor-stranded-cotton' },
    { title: 'DMC Stranded Cotton', hint: 'All colours', href: '/collection/dmc-stranded-cotton' },
    { title: 'Luca-S Metallic Range', hint: 'All colours', href: '/product/stranded-cotton-metalic?range=1' },
  ],
  // Patternly on kits, threads, fabric and petit point; never on yarn (same rule as the website).
  showPatternly: ({ productType, title, tags }) => {
    const hay = `${productType} ${title} ${tags.join(' ')}`.toLowerCase();
    if (['yarn', 'knit', 'crochet'].some((w) => hay.includes(w))) return false;
    return ['cross stitch', 'petit point', 'stranded', 'thread', 'mouline', 'aida', 'fabric', 'canvas', 'kit'].some((w) => hay.includes(w));
  },
  // Website buy box shows the clean kit name; the SKU is already on the small line above it.
  // 'Cross Stitch Kit Luca-S - "The Roses Garden", B717' -> 'The Roses Garden'
  displayTitle: ({ title, productType }) => {
    const q = title.match(/"([^"]{2,})"/);
    return q && /kit|petit point/i.test(`${productType} ${title}`) ? q[1].trim() : title;
  },
  // Luca-S Yarns: one colour chooser like the website yarn page.
  chooseLayout: (p) => (p.vendor?.toLowerCase() === 'luca-s yarns' && p.variants.nodes.length > 1 ? 'colours' : undefined),
};

export default lucas;

import type { Brand } from './types';

// Tokens copied from Patternly/HobbyJobby-Theme assets/hj-look.css (:root and night look).
const hobbyjobby: Brand = {
  id: 'hobbyjobby',
  name: 'HobbyJobby',
  shopDomain: 'hobbyjobby.co.uk',
  webDomains: ['hobbyjobby.co.uk', 'www.hobbyjobby.co.uk'],
  storefrontToken: process.env.EXPO_PUBLIC_HOBBYJOBBY_STOREFRONT_TOKEN,
  customerClientId: process.env.EXPO_PUBLIC_HOBBYJOBBY_CUSTOMER_CLIENT_ID || 'a6192486-58f9-44d1-977a-c17257c157ad', // public client id (Headless channel, Customer Account API)
  shopId: process.env.EXPO_PUBLIC_HOBBYJOBBY_SHOP_ID || '60710191338', // public: part of every sign-in address of the shop
  chatShop: 'hobbyjobby',
  helpPage: '/pages/contact',
  menuHandle: 'main-menu-2',
  freeDeliveryAt: 35,
  currency: 'GBP',
  fonts: {
    display: 'Fraunces_800ExtraBold',
    displayBold: 'Fraunces_900Black',
    body: 'NunitoSans_400Regular',
    bodyBold: 'NunitoSans_700Bold',
    bodyHeavy: 'NunitoSans_800ExtraBold',
  },
  day: {
    page: '#FFFCF5', cream: '#FFF8EA', ink: '#2B2118', accent: '#F2B807', accentInk: '#2B2118', sale: '#B3261E',
    soft: '#7A6650', mid: '#5A4A3A', line: '#EFE2C4', tint: '#FBF1DA', green: '#3C7A3F', card: '#FFFFFF',
    bar: 'rgba(255,248,234,0.94)',
  },
  night: {
    page: '#1D1610', cream: '#1D1610', ink: '#F6EAD2', accent: '#F2B807', accentInk: '#2B2118', sale: '#E4584C',
    soft: '#BFA98C', mid: '#D9C7AA', line: '#3D3024', tint: '#2A2018', green: '#7CC47F', card: '#2B2119',
    bar: 'rgba(43,33,25,0.94)',
  },
  // .hj-dm--c1 … c6 in hj-look.css
  menuTints: [
    ['#F7D9D2', '#B3261E'], ['#D9EBDD', '#3C7A3F'], ['#E6DDF3', '#6B4F9A'],
    ['#DCE8F4', '#2F6496'], ['#F6E7C8', '#9A6B2F'], ['#FBF1DA', '#2B2118'],
  ],
  promises: ['Free UK delivery over £35', 'Next-day delivery available', 'Refund guaranteed'],
  home: [
    { type: 'chips' },
    { type: 'hero', title: 'Create\nsomething.', collections: ['embroidery-threads', 'crochet-and-knitting-1', 'needlecrafts-kits'] },
    {
      type: 'crafts', title: 'Shop by craft', items: [
        { label: 'Kits', emblem: 'kit', href: '/collection/needlecrafts-kits' },
        { label: 'Yarn', emblem: 'yarn', href: '/collection/crochet-and-knitting-1' },
        { label: 'Threads', emblem: 'spool', href: '/threads' },
        { label: 'Fabric', emblem: 'fabric', href: '/collection/fabric-canvas' },
        { label: 'Hoops & frames', emblem: 'hoop', href: '/collection/hoops-frames' },
        { label: 'Storage', emblem: 'box', href: '/collection/storage-organizers' },
        { label: 'Supplies', emblem: 'scissors', href: '/collection/accessories-1' },
      ],
    },
    { type: 'banner', menuMatch: 'black friday', subtitle: 'Best prices now' },
    { type: 'rail', title: 'New in', collection: 'new-arrivals' },
    { type: 'promises' },
    {
      type: 'tiles', title: 'Pick a craft', items: [
        { label: 'Cross stitch kits', collection: 'needlecrafts-kits', wide: true },
        { label: 'Yarn', collection: 'crochet-and-knitting-1' },
        { label: 'Threads', collection: 'embroidery-threads' },
        { label: 'Fabric', collection: 'fabric-canvas' },
        { label: 'Hoops', collection: 'hoops-frames' },
      ],
    },
    { type: 'patternly', title: 'Photo to pattern. Chart on your phone.' },
    {
      type: 'brands', title: 'Brands we love', items: [
        { label: 'Luca-S', href: '/search?vendor=Luca-S' },
        { label: 'DMC', href: '/collection/dmc' },
        { label: 'Anchor', href: '/collection/anchor-1' },
        { label: 'Gutermann', href: '/collection/gutermann' },
        { label: 'All brands', href: '/web?url=/pages/brands' },
      ],
    },
  ],
  // Patternly is promoted only on kits, threads, fabric and cross stitch, never on yarn or hooks (website rule).
  showPatternly: ({ productType, title, tags }) => {
    const hay = `${productType} ${title} ${tags.join(' ')}`.toLowerCase();
    if (['yarn', 'knit', 'crochet', 'hook', 'macrame'].some((w) => hay.includes(w))) return false;
    return ['cross stitch', 'cross-stitch', 'petit point', 'needlepoint', 'tapestry', 'embroidery', 'stranded', 'thread', 'floss', 'mouline', 'aida', 'evenweave', 'fabric', 'canvas', 'hoop', 'kit']
      .some((w) => hay.includes(w));
  },
  shadeSection: 'hj-shades',
};

export default hobbyjobby;

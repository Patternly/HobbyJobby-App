export type Money = { amount: string; currencyCode?: string };
export type Image = { url: string; altText?: string | null; width?: number; height?: number };

export type MenuItem = {
  id: string;
  title: string;
  url: string | null;
  type: string; // COLLECTION, PRODUCT, PAGE, BLOG, ARTICLE, HTTP, FRONTPAGE, ...
  items?: MenuItem[];
};

export type ProductCard = {
  id: string;
  handle: string;
  title: string;
  vendor: string;
  productType: string;
  tags: string[];
  availableForSale: boolean;
  featuredImage: Image | null;
  priceRange: { minVariantPrice: Money };
  compareAtPriceRange: { maxVariantPrice: Money };
  variants: { nodes: { id: string; availableForSale: boolean }[] };
};

export type Variant = {
  id: string;
  title: string;
  sku: string | null;
  availableForSale: boolean;
  price: Money;
  compareAtPrice: Money | null;
  image: Image | null;
  selectedOptions: { name: string; value: string }[];
};

export type Product = Omit<ProductCard, "variants"> & {
  description: string;
  descriptionHtml: string;
  options: { name: string; optionValues: { name: string; swatch: { color: string | null } | null }[] }[];
  images: { nodes: Image[] };
  variants: { nodes: Variant[] };
  swatchGroup: { reference: { fields: { key: string; references: { nodes: ShadeProduct[] } | null }[] } | null } | null;
};

export type ShadeProduct = {
  handle: string;
  title: string;
  availableForSale: boolean;
  featuredImage: Image | null;
  variants: { nodes: { id: string; sku: string | null; title: string; availableForSale: boolean; price: Money; image: Image | null }[] };
};

/** One colour in a thread or yarn range, whatever it came from. */
export type Shade = {
  variantId: string;
  label: string; // "310", "Ecru"
  name: string; // "DMC Stranded Cotton 310"
  price: number;
  available: boolean;
  image?: string;
  tiny?: string;
};

export type Filter = {
  id: string;
  label: string;
  type: string;
  values: { id: string; label: string; count: number; input: string }[];
};

export type CartLine = {
  id: string;
  quantity: number;
  merchandise: { id: string; title: string; image: Image | null; price: Money; product: { title: string; handle: string; vendor: string } };
  cost: { totalAmount: Money };
};

export type Cart = {
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  cost: { subtotalAmount: Money };
  lines: { nodes: CartLine[] };
};

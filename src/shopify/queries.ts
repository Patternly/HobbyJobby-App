import { brand } from '../brands';

const CARD = `
  id handle title vendor productType tags availableForSale
  featuredImage { url altText width height }
  priceRange { minVariantPrice { amount currencyCode } }
  compareAtPriceRange { maxVariantPrice { amount currencyCode } }
  variants(first: 1) { nodes { id availableForSale } }
`;

export const MENU = `
query Menu($handle: String!) {
  menu(handle: $handle) {
    items { id title url type
      items { id title url type
        items { id title url type }
      }
    }
  }
}`;

export const COLLECTION = `
query Collection($handle: String!, $first: Int!, $after: String, $sortKey: ProductCollectionSortKeys, $reverse: Boolean, $filters: [ProductFilter!]) {
  collection(handle: $handle) {
    id title description
    image { url altText }
    products(first: $first, after: $after, sortKey: $sortKey, reverse: $reverse, filters: $filters) {
      filters { id label type values { id label count input } }
      pageInfo { hasNextPage endCursor }
      nodes { ${CARD} }
    }
  }
}`;

// The Storefront API cannot filter collections by handle, so each collection is asked for by its own
// alias. Many collections have no picture of their own: the best-selling product's picture stands in.
export const collectionImages = (handles: string[]) => `
query CollectionImages {
${handles.map((h, i) => `  c${i}: collection(handle: ${JSON.stringify(h)}) { handle image { url } products(first: 1, sortKey: BEST_SELLING) { nodes { featuredImage { url } } } }`).join('\n')}
}`;

// Metafields need the shop's Storefront token (tokenless access is refused), so the thread
// swatch group is only asked for when a token is set; shades then fall back to the theme section.
const SWATCH_GROUP = brand.storefrontToken ? `
    swatchGroup: metafield(namespace: "hub", key: "swatch_group") {
      reference { ... on Metaobject {
        fields { key references(first: 250) { nodes { ... on Product {
          handle title availableForSale featuredImage { url }
          variants(first: 50) { nodes { id sku title availableForSale price { amount } image { url } } }
        } } } }
      } }
    }
` : '';

export const PRODUCT = `
query Product($handle: String!) {
  product(handle: $handle) {
    id handle title vendor productType tags availableForSale
    featuredImage { url altText width height }
    priceRange { minVariantPrice { amount currencyCode } }
    compareAtPriceRange { maxVariantPrice { amount currencyCode } }
    description descriptionHtml
    options { name optionValues { name swatch { color } } }
    images(first: 20) { nodes { url altText width height } }
    variants(first: 250) { nodes {
      id title sku availableForSale
      price { amount currencyCode } compareAtPrice { amount currencyCode }
      image { url altText }
      selectedOptions { name value }
    } }
    ${SWATCH_GROUP}
  }
}`;

export const RECOMMEND = `
query Recommend($id: ID!) {
  productRecommendations(productId: $id) { ${CARD} }
}`;

export const SEARCH = `
query Search($q: String!, $first: Int!, $after: String) {
  search(query: $q, first: $first, after: $after, types: PRODUCT) {
    totalCount
    pageInfo { hasNextPage endCursor }
    nodes { ... on Product { ${CARD} } }
  }
}`;

export const PRODUCTS_QUERY = `
query Products($q: String!, $first: Int!, $after: String) {
  products(query: $q, first: $first, after: $after, sortKey: BEST_SELLING) {
    pageInfo { hasNextPage endCursor }
    nodes { ${CARD} }
  }
}`;

const CART = `
  id checkoutUrl totalQuantity
  cost { subtotalAmount { amount currencyCode } }
  lines(first: 100) { nodes {
    id quantity
    cost { totalAmount { amount currencyCode } }
    merchandise { ... on ProductVariant {
      id title image { url altText } price { amount currencyCode }
      product { title handle vendor }
    } }
  } }
`;

export const CART_GET = `query Cart($id: ID!) { cart(id: $id) { ${CART} } }`;
export const CART_CREATE = `mutation CartCreate($lines: [CartLineInput!]) {
  cartCreate(input: { lines: $lines }) { cart { ${CART} } userErrors { message } } }`;
export const CART_ADD = `mutation CartAdd($id: ID!, $lines: [CartLineInput!]!) {
  cartLinesAdd(cartId: $id, lines: $lines) { cart { ${CART} } userErrors { message } } }`;
export const CART_IDENTITY = `mutation CartIdentity($id: ID!, $token: String!) {
  cartBuyerIdentityUpdate(cartId: $id, buyerIdentity: { customerAccessToken: $token }) { cart { checkoutUrl } userErrors { message } } }`;
export const CART_UPDATE = `mutation CartUpdate($id: ID!, $lines: [CartLineUpdateInput!]!) {
  cartLinesUpdate(cartId: $id, lines: $lines) { cart { ${CART} } userErrors { message } } }`;

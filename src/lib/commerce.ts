import type { CartLine, OrderStatus, PagedResult, Product, ProductSummary, ShippingSettings } from "@/types";

export const formatMoney = (minor: number, currency = "INR") => {
  const code = (currency || "INR").toUpperCase();
  const locale = code === "USD" ? "en-US" : "en-IN";
  const hasCents = minor % 100 !== 0;
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: code,
      maximumFractionDigits: hasCents ? 2 : 0,
    }).format(minor / 100);
  } catch {
    return `${code} ${(minor / 100).toFixed(hasCents ? 2 : 0)}`;
  }
};

export function usdMinor(product: ProductSummary) {
  const cents = product.priceMinorUsd ?? (product.priceUsd == null ? null : Math.round(product.priceUsd * 100));
  return cents != null && Number.isSafeInteger(cents) && cents >= 0 ? cents : null;
}

// Public catalogue responses expose price/priceMinor in the requested currency.
// Admin records can also include both currencies explicitly.
export function withUsdPrice<T extends ProductSummary>(book: T, source?: ProductSummary): T {
  if (!source || book.id !== source.id || usdMinor(book) != null) return book;
  const cents = usdMinor(source) ?? (source.currency === "USD" ? source.priceMinor : null);
  if (cents == null || !Number.isSafeInteger(cents) || cents < 0) return book;
  return { ...book, priceUsd: cents / 100, priceMinorUsd: cents };
}

export async function loadPricedCatalogue(
  fetchPage: (path: string) => Promise<PagedResult<ProductSummary>>,
  fallback: ProductSummary[] = []
) {
  async function collect(currency: "INR" | "USD") {
    const books: ProductSummary[] = [];
    for (let page = 1; ; page++) {
      const result = await fetchPage(`books?page=${page}&pageSize=100&currency=${currency}`);
      books.push(...result.items);
      if (!result.hasNext || !result.items.length) return books;
    }
  }
  const [books, dollars] = await Promise.all([collect("INR"), collect("USD").catch(() => fallback)]);
  const byId = new Map(dollars.map(book => [book.id, book]));
  return books.map(book => withUsdPrice(book, byId.get(book.id)));
}

// Always start with the original catalogue record so switching back restores INR and MRP.
export function storefrontPrice<T extends ProductSummary>(product: T, currency: "USD" | "INR"): T {
  if (currency === "INR") return product;
  const cents = usdMinor(product);
  if (cents == null) return { ...product, price: 0, priceMinor: 0, currency, currencySymbol: "$", mrp: null, availability: "unavailable" };
  return { ...product, price: cents / 100, priceMinor: cents, currency, currencySymbol: "$", mrp: null };
}

export function hasPrice(product: ProductSummary) {
  return product.currency !== "USD" || usdMinor(product) != null;
}

export function formatProductPrice(product: ProductSummary) {
  if (!hasPrice(product)) return "USD unavailable";
  return formatMoney(product.priceMinor, product.currency);
}

export function homepageShelf(products: ProductSummary[], fallback: ProductSummary[]) {
  const published = (book: ProductSummary) => !book.status || book.status === "published";
  const featured = products.filter(book => book.featured && published(book));
  return featured.length ? featured : fallback.filter(published).slice(0, 10);
}

export function toSummary(product: Product): ProductSummary {
  return {
    id: product.id, slug: product.slug, title: product.title, author: product.author,
    shortDescription: product.shortDescription, edition: product.edition, language: product.language, image: product.image, backImage: product.backImage, spineImage: product.spineImage, price: product.price,
    priceMinor: product.priceMinor, priceUsd: product.priceUsd, priceMinorUsd: product.priceMinorUsd, currency: product.currency, currencySymbol: product.currencySymbol, mrp: product.mrp,
    availability: product.availability,
    stock: product.stock ?? null, trackInventory: product.trackInventory, category: product.category,
    series: product.series, featured: product.featured, type: product.type, status: product.status
  };
}

export function searchProducts<T extends Product | ProductSummary>(products: T[], query: string): T[] {
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (!terms.length) return products;
  return products.filter(product => terms.every(term =>
    [product.title, product.author, product.language, product.series, product.id,
      "searchText" in product ? String(product.searchText) : ""]
      .join(" ").toLowerCase().includes(term)
  ));
}

export interface CatalogueFilters {
  query?: string;
  language?: string;
  availability?: string;
  maxPriceMinor?: number;
  sort?: "popular" | "newest" | "price-asc" | "price-desc";
}

export function filterProducts(products: ProductSummary[], filters: CatalogueFilters): ProductSummary[] {
  const filtered = searchProducts(products, filters.query || "").filter(product =>
    (!filters.language || product.language === filters.language) &&
    (!filters.availability || product.availability === filters.availability) &&
    (!filters.maxPriceMinor || (hasPrice(product) && product.priceMinor <= filters.maxPriceMinor))
  );
  return [...filtered].sort((a, b) => {
    if (filters.sort?.startsWith("price-") && hasPrice(a) !== hasPrice(b)) return hasPrice(a) ? -1 : 1;
    if (filters.sort === "price-asc") return a.priceMinor - b.priceMinor;
    if (filters.sort === "price-desc") return b.priceMinor - a.priceMinor;
    if (filters.sort === "newest") return Number(b.id) - Number(a.id);
    return Number(b.featured) - Number(a.featured) || Number(b.id) - Number(a.id);
  });
}

export function cartSubtotal(lines: CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.priceMinor * line.quantity, 0);
}

export function calculateShipping(subtotalMinor: number, settings: ShippingSettings): number {
  if (settings.freeShippingThresholdMinor !== null && subtotalMinor >= settings.freeShippingThresholdMinor) return 0;
  return subtotalMinor > 0 ? settings.baseRateMinor : 0;
}

export function validQuantity(quantity: number, stock: number | null, trackInventory: boolean): boolean {
  return Number.isInteger(quantity) && quantity >= 1 && quantity <= 10 && (!trackInventory || (stock !== null && quantity <= stock));
}

const transitions: Record<OrderStatus, OrderStatus[]> = {
  payment_pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "awaiting_adjustment_payment", "ready_for_dispatch", "cancelled"],
  processing: ["awaiting_adjustment_payment", "ready_for_dispatch", "shipped", "cancelled"],
  awaiting_adjustment_payment: ["ready_for_dispatch", "processing", "cancelled"],
  ready_for_dispatch: ["shipped", "awaiting_adjustment_payment", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: []
};

export function canTransitionOrder(from: OrderStatus, to: OrderStatus): boolean {
  return from === to || transitions[from].includes(to);
}

export function isServiceablePincode(pincode: string, settings: ShippingSettings): boolean {
  if (!/^\d{6}$/.test(pincode)) return false;
  if (settings.serviceablePincodes.length) return settings.serviceablePincodes.includes(pincode);
  return settings.previewAcceptAnySixDigitPin;
}

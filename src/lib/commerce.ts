import type { CartLine, OrderStatus, Product, ProductSummary, ShippingSettings } from "@/types";

export const formatMoney = (minor: number, currency = "INR") =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(minor / 100);

export function toSummary(product: Product): ProductSummary {
  return {
    id: product.id, slug: product.slug, title: product.title, author: product.author,
    shortDescription: product.shortDescription, language: product.language, image: product.image, backImage: product.backImage, price: product.price,
    priceMinor: product.priceMinor, currency: product.currency, availability: product.availability,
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
    (!filters.maxPriceMinor || product.priceMinor <= filters.maxPriceMinor)
  );
  return [...filtered].sort((a, b) => {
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
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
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

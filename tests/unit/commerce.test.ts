import { describe, expect, it } from "vitest";
import { homepageShelf } from "@/lib/commerce";
import { loadPricedCatalogue, storefrontPrice, formatProductPrice, calculateShipping, canTransitionOrder, cartSubtotal, filterProducts, formatMoney, isServiceablePincode, validQuantity } from "@/lib/commerce";
import type { CartLine, ProductSummary, ShippingSettings } from "@/types";

const shipping: ShippingSettings = { baseRateMinor: 9000, freeShippingThresholdMinor: null, serviceablePincodes: [], deliveryEstimate: "", previewAcceptAnySixDigitPin: true };
const product: ProductSummary = { id: "1", slug: "book", title: "A Book", author: "Author", shortDescription: "Test book description", language: "English", image: "/book.webp", price: 100, priceMinor: 10000, currency: "INR", availability: "available", stock: null, trackInventory: false, category: "books", series: "Series", featured: false, type: "physical_book", status: "published" };
const line: CartLine = { bookId: "1", quantity: 2, title: "A Book", author: "Author", type: "physical_book", slug: "book", image: "/book.webp", priceMinor: 10000, currency: "INR", language: "English", availability: "available", lineTotalMinor: 20000 };
describe("commerce invariants", () => {
  it("shows every featured public book in catalogue order, including those beyond ten", () => {
    const picks = Array.from({ length: 12 }, (_, i) => ({ ...product, id: String(i + 10), featured: true, status: undefined }));
    expect(homepageShelf([product, ...picks, { ...product, featured: true, status: "draft" },
      { ...product, featured: true, status: "deleted" }], [product])).toEqual(picks);
    expect(homepageShelf([{ ...picks[0], featured: false }, ...picks.slice(1)], [product])).toEqual(picks.slice(1));
  });
  it("uses the curated fallback only when no public books are featured", () => {
    expect(homepageShelf([product], [{ ...product, status: "draft" }, product])).toEqual([product]);
  });
  it("matches separate currency responses by ID without converting INR", async () => {
    const second = { ...product, id: "2" };
    const books = await loadPricedCatalogue(async path => ({
      items: path.includes("currency=USD")
        ? [{ ...second, currency: "USD", price: 55, priceMinor: 5500 }, { ...product, currency: "USD", price: 50, priceMinor: 5000 }]
        : [product, second],
      page: 1, pageSize: 100, totalItems: 2, totalPages: 1, hasPrevious: false, hasNext: false
    }));
    expect(books.map(book => formatProductPrice(storefrontPrice(book, "USD")))).toEqual(["$50", "$55"]);
    expect(books[0].priceMinor).toBe(10000);
  });
  it("uses independently entered prices, retaining the original INR amount and MRP", () => {
    const book = { ...product, priceUsd: 17.35, priceMinorUsd: 1735, mrp: 120 };
    const usd = storefrontPrice(book, "USD");
    expect(usd).toMatchObject({ price: 17.35, priceMinor: 1735, currency: "USD", mrp: null });
    expect(formatProductPrice(usd)).toBe("$17.35");
    expect(storefrontPrice(book, "INR")).toMatchObject({ priceMinor: 10000, mrp: 120 });
  });
  it("distinguishes zero from missing USD and accepts decimal-only amounts", () => {
    expect(storefrontPrice({ ...product, priceUsd: 12.46 }, "USD").priceMinor).toBe(1246);
    expect(formatProductPrice(storefrontPrice({ ...product, priceMinorUsd: 0 }, "USD"))).toBe("$0");
    const missing = storefrontPrice(product, "USD");
    expect(missing.availability).toBe("unavailable");
    expect(formatProductPrice(missing)).toBe("USD unavailable");
    expect(filterProducts([missing], { maxPriceMinor: 99999 })).toHaveLength(0);
  });
  it("uses integer minor-unit arithmetic", () => expect(cartSubtotal([line])).toBe(20000));
  it("calculates configured shipping and free threshold", () => { expect(calculateShipping(10000, shipping)).toBe(9000); expect(calculateShipping(10000, { ...shipping, freeShippingThresholdMinor: 10000 })).toBe(0); expect(calculateShipping(0, shipping)).toBe(0); });
  it("enforces quantity and tracked stock bounds", () => { expect(validQuantity(1, null, false)).toBe(true); expect(validQuantity(11, null, false)).toBe(false); expect(validQuantity(2, 1, true)).toBe(false); expect(validQuantity(1, null, true)).toBe(false); });
  it("prevents illegal and backward order transitions", () => { expect(canTransitionOrder("confirmed", "processing")).toBe(true); expect(canTransitionOrder("delivered", "processing")).toBe(false); expect(canTransitionOrder("cancelled", "confirmed")).toBe(false); expect(canTransitionOrder("payment_pending", "processing")).toBe(false); });
  it("validates serviceability without assuming unknown production PINs", () => { expect(isServiceablePincode("560042", shipping)).toBe(true); expect(isServiceablePincode("56004", shipping)).toBe(false); expect(isServiceablePincode("560042", { ...shipping, previewAcceptAnySixDigitPin: false })).toBe(false); expect(isServiceablePincode("560042", { ...shipping, serviceablePincodes: ["560042"] })).toBe(true); });
  it("filters and sorts real product summaries", () => { const expensive = { ...product, id: "2", title: "Other", priceMinor: 20000, language: "Hindi" }; expect(filterProducts([product, expensive], { language: "Hindi" })).toHaveLength(1); expect(filterProducts([product, expensive], { sort: "price-asc" })[0]?.id).toBe("1"); expect(filterProducts([product, expensive], { query: "author" })).toHaveLength(2); });
  it("supports adjustment and ready_for_dispatch order transitions", () => { expect(canTransitionOrder("processing", "awaiting_adjustment_payment")).toBe(true); expect(canTransitionOrder("awaiting_adjustment_payment", "ready_for_dispatch")).toBe(true); expect(canTransitionOrder("ready_for_dispatch", "shipped")).toBe(true); expect(canTransitionOrder("shipped", "awaiting_adjustment_payment")).toBe(false); });
  it("formats INR and USD currencies safely", () => { expect(formatMoney(45000, "INR")).toContain("450"); expect(formatMoney(1250, "USD")).toContain("12.50"); expect(formatMoney(1200, "USD")).toContain("12"); });
});

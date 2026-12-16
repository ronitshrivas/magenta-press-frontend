import { describe, expect, it } from "vitest";
import { calculateShipping, canTransitionOrder, cartSubtotal, filterProducts, isServiceablePincode, validQuantity } from "@/lib/commerce";
import type { CartLine, ProductSummary, ShippingSettings } from "@/types";

const shipping: ShippingSettings = { baseRateMinor: 9000, freeShippingThresholdMinor: null, serviceablePincodes: [], deliveryEstimate: "", previewAcceptAnySixDigitPin: true };
const product: ProductSummary = { id: "1", slug: "book", title: "A Book", author: "Author", shortDescription: "Test book description", language: "English", image: "/book.webp", price: 100, priceMinor: 10000, currency: "INR", availability: "available", stock: null, trackInventory: false, category: "books", series: "Series", featured: false, type: "physical_book", status: "published" };
const line: CartLine = { bookId: "1", quantity: 2, title: "A Book", author: "Author", type: "physical_book", slug: "book", image: "/book.webp", priceMinor: 10000, currency: "INR", language: "English", availability: "available", lineTotalMinor: 20000 };
describe("commerce invariants", () => {
  it("uses integer minor-unit arithmetic", () => expect(cartSubtotal([line])).toBe(20000));
  it("calculates configured shipping and free threshold", () => { expect(calculateShipping(10000, shipping)).toBe(9000); expect(calculateShipping(10000, { ...shipping, freeShippingThresholdMinor: 10000 })).toBe(0); expect(calculateShipping(0, shipping)).toBe(0); });
  it("enforces quantity and tracked stock bounds", () => { expect(validQuantity(1, null, false)).toBe(true); expect(validQuantity(11, null, false)).toBe(false); expect(validQuantity(2, 1, true)).toBe(false); expect(validQuantity(1, null, true)).toBe(false); });
  it("prevents illegal and backward order transitions", () => { expect(canTransitionOrder("confirmed", "processing")).toBe(true); expect(canTransitionOrder("delivered", "processing")).toBe(false); expect(canTransitionOrder("cancelled", "confirmed")).toBe(false); expect(canTransitionOrder("payment_pending", "processing")).toBe(false); });
  it("validates serviceability without assuming unknown production PINs", () => { expect(isServiceablePincode("560042", shipping)).toBe(true); expect(isServiceablePincode("56004", shipping)).toBe(false); expect(isServiceablePincode("560042", { ...shipping, previewAcceptAnySixDigitPin: false })).toBe(false); expect(isServiceablePincode("560042", { ...shipping, serviceablePincodes: ["560042"] })).toBe(true); });
  it("filters and sorts real product summaries", () => { const expensive = { ...product, id: "2", title: "Other", priceMinor: 20000, language: "Hindi" }; expect(filterProducts([product, expensive], { language: "Hindi" })).toHaveLength(1); expect(filterProducts([product, expensive], { sort: "price-asc" })[0]?.id).toBe("1"); expect(filterProducts([product, expensive], { query: "author" })).toHaveLength(2); });
});

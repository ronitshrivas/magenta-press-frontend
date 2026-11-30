import { describe, expect, it } from "vitest";
import { razorpayCallbackSignature, safeEqual } from "../../functions/src/payment-security";

describe("Razorpay callback authentication", () => {
  it("matches a fixed provider-signature test vector", () => {
    expect(razorpayCallbackSignature("test-secret", "order_123", "pay_456")).toBe("3d11ef56573a9e31769e78a41f41a18d4af118e57d57888eef2f0dda4a479357");
  });

  it("rejects invalid and differently sized signatures", () => {
    const expected = razorpayCallbackSignature("test-secret", "order_123", "pay_456");
    expect(safeEqual(expected, expected)).toBe(true);
    expect(safeEqual("0".repeat(64), expected)).toBe(false);
    expect(safeEqual("short", expected)).toBe(false);
  });
});

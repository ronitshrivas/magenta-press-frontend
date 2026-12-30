import { describe, expect, it } from "vitest";
import {
  buildCcAvenueInitiationPath,
  detectPaymentReturnState,
  extractCcAvenueFormPayload,
  isCcAvenueActive,
  isCcAvenueUrlAllowed,
} from "@/lib/payments";

describe("CCAvenue payment helpers", () => {
  it("allows only HTTPS official CCAvenue redirect URLs", () => {
    expect(isCcAvenueUrlAllowed("https://secure.ccavenue.com/transaction/transaction.do?command=initiateTransaction")).toBe(true);
    expect(isCcAvenueUrlAllowed("https://test.ccavenue.com/transaction/transaction.do?command=initiateTransaction")).toBe(true);
    expect(isCcAvenueUrlAllowed("http://secure.ccavenue.com/transaction/transaction.do")).toBe(false);
    expect(isCcAvenueUrlAllowed("https://ccavenue.com.evil.com/pay")).toBe(false);
    expect(isCcAvenueUrlAllowed("https://evil.com/ccavenue.com")).toBe(false);
    expect(isCcAvenueUrlAllowed("javascript:alert(1)")).toBe(false);
    expect(isCcAvenueUrlAllowed("https://user:pass@secure.ccavenue.com/pay")).toBe(false);
  });

  it("builds safe BFF initiation paths from config or default", () => {
    expect(buildCcAvenueInitiationPath("ORD-123")).toBe("payments/ccavenue/initiate/ORD-123");
    expect(buildCcAvenueInitiationPath("ORD/123", "/api/payments/ccavenue/initiate/{orderId}"))
      .toBe("payments/ccavenue/initiate/ORD%2F123");
    expect(buildCcAvenueInitiationPath("ORD-99", "/api/admin/evil/{orderId}"))
      .toBe("payments/ccavenue/initiate/ORD-99");
  });

  it("extracts camelCase, snake_case, and fields dictionary payloads", () => {
    expect(extractCcAvenueFormPayload({
      actionUrl: "https://secure.ccavenue.com/transaction/transaction.do?command=initiateTransaction",
      encRequest: "abc123",
      accessCode: "AVXX0000",
    })).toEqual({
      actionUrl: "https://secure.ccavenue.com/transaction/transaction.do?command=initiateTransaction",
      fields: { encRequest: "abc123", access_code: "AVXX0000" },
    });

    expect(extractCcAvenueFormPayload({
      url: "https://test.ccavenue.com/transaction/transaction.do?command=initiateTransaction",
      fields: { encRequest: "xyz", access_code: "TESTCODE", custom: "1" },
    })).toEqual({
      actionUrl: "https://test.ccavenue.com/transaction/transaction.do?command=initiateTransaction",
      fields: { encRequest: "xyz", access_code: "TESTCODE", custom: "1" },
    });
  });

  it("rejects untrusted URLs or incomplete CCAvenue payloads", () => {
    expect(() => extractCcAvenueFormPayload({
      actionUrl: "https://evil.example/pay",
      encRequest: "abc",
      accessCode: "123",
    })).toThrow();
    expect(() => extractCcAvenueFormPayload({
      actionUrl: "https://secure.ccavenue.com/transaction/transaction.do",
      encRequest: "",
      accessCode: "123",
    })).toThrow();
    expect(() => extractCcAvenueFormPayload({
      actionUrl: "https://secure.ccavenue.com/transaction/transaction.do",
      encRequest: "abc",
    })).toThrow();
  });

  it("detects callback return states and active provider", () => {
    expect(isCcAvenueActive({ provider: "ccavenue" })).toBe(true);
    expect(isCcAvenueActive({ provider: "razorpay" })).toBe(false);
    expect(detectPaymentReturnState({ payment: "success" })?.kind).toBe("success");
    expect(detectPaymentReturnState({ status: "Aborted" })?.kind).toBe("aborted");
    expect(detectPaymentReturnState({ payment: "failed" })?.kind).toBe("failed");
    expect(detectPaymentReturnState({ payment: "retry" })?.kind).toBe("retry");
    expect(detectPaymentReturnState({})).toBeNull();
  });
});

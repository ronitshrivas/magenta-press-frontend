import { describe, expect, it } from "vitest";
import { normalizeEnumsFromApi, serializeEnumsForApi } from "@/lib/wire";

describe("wire enum translation", () => {
  it("converts backend PascalCase enums to snake_case wire values", () => {
    const input = {
      type: "PhysicalBook",
      availability: "Preorder",
      status: "PaymentPending",
      paymentStatus: "Succeeded",
      cancellationStatus: "Requested",
      title: "Not An Enum",
      items: [{ type: "Ebook", status: "Delivered" }]
    };
    expect(normalizeEnumsFromApi(input)).toEqual({
      type: "physical_book",
      availability: "preorder",
      status: "payment_pending",
      paymentStatus: "succeeded",
      cancellationStatus: "requested",
      title: "Not An Enum",
      items: [{ type: "ebook", status: "delivered" }]
    });
  });

  it("leaves already-lowercase values (enquiry status) untouched", () => {
    expect(normalizeEnumsFromApi({ status: "new", topic: "General" })).toEqual({ status: "new", topic: "General" });
  });

  it("converts outgoing snake_case enums back to member names", () => {
    expect(serializeEnumsForApi({ type: "physical_book", availability: "available", status: "published", name: "keep_me" }))
      .toEqual({ type: "PhysicalBook", availability: "Available", status: "Published", name: "keep_me" });
  });

  it("normalizes order summary fulfilmentStatus and payment kind enums", () => {
    expect(normalizeEnumsFromApi({
      fulfilmentStatus: "AwaitingAdjustmentPayment",
      payments: [{ kind: "Adjustment", status: "Pending" }]
    })).toEqual({
      fulfilmentStatus: "awaiting_adjustment_payment",
      payments: [{ kind: "adjustment", status: "pending" }]
    });
  });
});

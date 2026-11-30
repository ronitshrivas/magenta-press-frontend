import { createHmac, timingSafeEqual } from "node:crypto";

export function safeEqual(actual: string, expected: string) {
  const a = Buffer.from(actual);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function razorpayCallbackSignature(secret: string, razorpayOrderId: string, paymentId: string) {
  return createHmac("sha256", secret).update(`${razorpayOrderId}|${paymentId}`).digest("hex");
}

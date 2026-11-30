"use client";

import { httpsCallable } from "firebase/functions";
import { getClientFirebase } from "@/lib/firebase/client";
import type { PaymentStart } from "@/components/StoreProvider";
import type { Address, UserProfile } from "@/types";

declare global { interface Window { Razorpay?: new (options: Record<string, unknown>) => { open: () => void } } }
function loadScript() { return new Promise<void>((resolve, reject) => { if (window.Razorpay) { resolve(); return; } const existing = document.querySelector<HTMLScriptElement>("script[data-razorpay]"); if (existing) { existing.addEventListener("load", () => resolve()); existing.addEventListener("error", reject); return; } const script = document.createElement("script"); script.src = "https://checkout.razorpay.com/v1/checkout.js"; script.async = true; script.dataset.razorpay = "true"; script.onload = () => resolve(); script.onerror = () => reject(new Error("Could not load the secure payment window")); document.head.appendChild(script); }); }
export async function launchRazorpay(payment: PaymentStart, user: UserProfile, address: Address): Promise<boolean> {
  if (payment.provider !== "razorpay" || !payment.razorpayOrderId || !payment.keyId) throw new Error("Payment provider response is incomplete");
  await loadScript(); const firebase = getClientFirebase(); if (!firebase || !window.Razorpay) throw new Error("Firebase payment verification is unavailable");
  return new Promise<boolean>((resolve, reject) => {
    let settled = false; const finish = (value: boolean) => { if (!settled) { settled = true; resolve(value); } };
    const checkout = new window.Razorpay!({ key: payment.keyId, amount: payment.amountMinor, currency: payment.currency, name: "MagentaPress", description: `Order ${payment.orderId}`, order_id: payment.razorpayOrderId, prefill: { name: address.fullName, email: user.email, contact: address.phone }, notes: { orderId: payment.orderId }, theme: { color: "#A80D4F" }, modal: { ondismiss: () => finish(false) }, handler: async (response: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => { try { await httpsCallable(firebase.functions, "verifyRazorpayPayment")({ orderId: payment.orderId, razorpayOrderId: response.razorpay_order_id, paymentId: response.razorpay_payment_id, signature: response.razorpay_signature }); finish(true); } catch (error) { reject(error); } } });
    checkout.open();
  });
}

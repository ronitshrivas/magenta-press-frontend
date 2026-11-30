import { createHmac } from "node:crypto";
import { initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";
import { setGlobalOptions } from "firebase-functions/v2";
import { defineSecret, defineString } from "firebase-functions/params";
import { onDocumentUpdated, onDocumentWritten } from "firebase-functions/v2/firestore";
import { HttpsError, onCall, onRequest } from "firebase-functions/v2/https";
import { z } from "zod";
import { razorpayCallbackSignature, safeEqual } from "./payment-security";

initializeApp();
setGlobalOptions({ region: "asia-south1", maxInstances: 10 });
const db = getFirestore();
const provider = defineString("PAYMENT_PROVIDER", { default: "disabled" });
const allowEmulator = defineString("ALLOW_EMULATOR_PAYMENT", { default: "false" });
const requireAppCheck = defineString("REQUIRE_APP_CHECK", { default: "false" });
const razorpayKeyId = defineString("RAZORPAY_KEY_ID", { default: "" });
const razorpaySecret = defineSecret("RAZORPAY_KEY_SECRET");
const razorpayWebhookSecret = defineSecret("RAZORPAY_WEBHOOK_SECRET");

const addressSchema = z.object({ id: z.string().max(100).optional(), fullName: z.string().trim().min(2).max(120), phone: z.string().regex(/^[+]?[0-9\s-]{10,15}$/), line1: z.string().trim().min(5).max(250), line2: z.string().max(250).optional(), city: z.string().trim().min(2).max(100), state: z.string().trim().min(2).max(100), pincode: z.string().regex(/^\d{6}$/), country: z.literal("India"), isDefault: z.boolean().optional() });
const itemSchema = z.object({ productId: z.string().min(1).max(100), quantity: z.number().int().min(1).max(10) });
const checkoutSchema = z.object({ address: addressSchema, items: z.array(itemSchema).min(1).max(50) });
type PaymentProvider = "disabled" | "emulator" | "razorpay";
type ProductRecord = { title: string; slug: string; image: string; author: string; type: string; language: string; priceMinor: number; availability: string; stock: number | null; trackInventory: boolean; status: string };
function checkAppCheck(app: unknown) { if (requireAppCheck.value() === "true" && !app) throw new HttpsError("failed-precondition", "App Check is required"); }
function serviceable(pincode: string, settings: FirebaseFirestore.DocumentData | undefined) { const pins = Array.isArray(settings?.serviceablePincodes) ? settings.serviceablePincodes as string[] : []; return pins.length ? pins.includes(pincode) : settings?.previewAcceptAnySixDigitPin === true; }

export const createPayment = onCall({ secrets: [razorpaySecret] }, async request => {
  checkAppCheck(request.app);
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in before checkout");
  const parsed = checkoutSchema.safeParse(request.data); if (!parsed.success) throw new HttpsError("invalid-argument", "Invalid checkout data");
  const gateway = provider.value() as PaymentProvider;
  if (gateway === "disabled") throw new HttpsError("failed-precondition", "Payments are not configured");
  if (gateway === "emulator" && (allowEmulator.value() !== "true" || process.env.FUNCTIONS_EMULATOR !== "true")) throw new HttpsError("failed-precondition", "Emulator payment is unavailable");
  // Reject an incomplete gateway configuration before reserving inventory.
  if (gateway === "razorpay" && (!razorpayKeyId.value() || !razorpaySecret.value())) throw new HttpsError("failed-precondition", "Razorpay is not configured");
  const uniqueItems = [...new Map(parsed.data.items.map(item => [item.productId, item])).values()];
  const orderRef = db.collection("orders").doc(); const paymentRef = db.collection("payments").doc();
  let totalMinor = 0;
  try {
    await db.runTransaction(async transaction => {
      const productRefs = uniqueItems.map(item => db.collection("products").doc(item.productId));
      const shippingRef = db.collection("settings").doc("shipping-public");
      const [productSnaps, shippingSnap] = await Promise.all([transaction.getAll(...productRefs), transaction.get(shippingRef)]);
      if (!serviceable(parsed.data.address.pincode, shippingSnap.data())) throw new HttpsError("failed-precondition", "Delivery PIN is not serviceable");
      const lines = productSnaps.map((snap, index) => {
        if (!snap.exists) throw new HttpsError("not-found", "A product no longer exists");
        const product = snap.data() as ProductRecord; const quantity = uniqueItems[index]!.quantity;
        if (product.status !== "published" || !["available", "preorder"].includes(product.availability)) throw new HttpsError("failed-precondition", `${product.title} is unavailable`);
        if (product.trackInventory && (product.stock === null || product.stock < quantity)) throw new HttpsError("resource-exhausted", `${product.title} has insufficient stock`);
        return { productId: snap.id, quantity, title: product.title, slug: product.slug, image: product.image, author: product.author, type: product.type, priceMinor: product.priceMinor, currency: "INR" as const, language: product.language, availability: product.availability };
      });
      const subtotalMinor = lines.reduce((sum, line) => sum + line.priceMinor * line.quantity, 0);
      const shipping = shippingSnap.data() || {};
      const shippingMinor = shipping.freeShippingThresholdMinor !== null && subtotalMinor >= Number(shipping.freeShippingThresholdMinor) ? 0 : Number(shipping.baseRateMinor || 0);
      totalMinor = subtotalMinor + shippingMinor;
      lines.forEach((line, index) => { const product = productSnaps[index]!.data() as ProductRecord; if (product.trackInventory) { transaction.update(productRefs[index]!, { stock: FieldValue.increment(-line.quantity), updatedAt: FieldValue.serverTimestamp() }); transaction.set(db.collection("inventoryLogs").doc(), { productId: line.productId, delta: -line.quantity, reason: "order_reservation", orderId: orderRef.id, createdAt: FieldValue.serverTimestamp() }); } });
      const order = { uid: request.auth!.uid, email: request.auth!.token.email || "", items: lines, subtotalMinor, shippingMinor, totalMinor, currency: "INR", status: "payment_pending", paymentStatus: "pending", paymentProvider: gateway, address: { ...parsed.data.address, id: parsed.data.address.id || "checkout" }, inventoryReserved: true, createdAt: new Date().toISOString(), updatedAt: FieldValue.serverTimestamp() };
      transaction.create(orderRef, order); transaction.create(paymentRef, { orderId: orderRef.id, uid: request.auth!.uid, provider: gateway, amountMinor: totalMinor, currency: "INR", status: "pending", createdAt: FieldValue.serverTimestamp() });
    });
  } catch (error) { if (error instanceof HttpsError) throw error; throw new HttpsError("internal", "Could not create the order"); }
  if (gateway === "emulator") return { orderId: orderRef.id, paymentId: paymentRef.id, provider: gateway, amountMinor: totalMinor, currency: "INR" };
  if (gateway !== "razorpay") throw new HttpsError("failed-precondition", "Payment provider is unsupported");
  try {
    const response = await fetch("https://api.razorpay.com/v1/orders", { method: "POST", headers: { Authorization: `Basic ${Buffer.from(`${razorpayKeyId.value()}:${razorpaySecret.value()}`).toString("base64")}`, "Content-Type": "application/json" }, body: JSON.stringify({ amount: totalMinor, currency: "INR", receipt: orderRef.id, notes: { orderId: orderRef.id } }) });
    const result = await response.json() as { id?: string; error?: { description?: string } };
    if (!response.ok || !result.id) throw new Error(result.error?.description || "Provider rejected order");
    await paymentRef.update({ providerOrderId: result.id, updatedAt: FieldValue.serverTimestamp() });
    return { orderId: orderRef.id, paymentId: paymentRef.id, provider: gateway, razorpayOrderId: result.id, keyId: razorpayKeyId.value(), amountMinor: totalMinor, currency: "INR" };
  } catch {
    await paymentRef.update({ status: "failed", updatedAt: FieldValue.serverTimestamp() });
    await releaseReservation(orderRef.id, "provider_order_failed");
    throw new HttpsError("internal", "Payment provider could not create an order");
  }
});

async function markSucceeded(orderId: string, paymentReference: string) {
  await db.runTransaction(async transaction => {
    const orderRef = db.collection("orders").doc(orderId); const paymentQuery = db.collection("payments").where("orderId", "==", orderId).limit(1);
    const [snap, payments] = await Promise.all([transaction.get(orderRef), transaction.get(paymentQuery)]); const order = snap.data();
    if (!snap.exists || !order) throw new Error("Order not found");
    if (order.paymentStatus === "succeeded") return;
    if (order.status === "cancelled") throw new Error("Cancelled order cannot be paid");
    if (!payments.empty) transaction.update(payments.docs[0]!.ref, { status: "succeeded", providerPaymentId: paymentReference, updatedAt: FieldValue.serverTimestamp() });
    transaction.update(orderRef, { paymentStatus: "succeeded", status: "confirmed", paidAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
  });
}
async function releaseReservation(orderId: string, reason: string) {
  await db.runTransaction(async transaction => {
    const ref = db.collection("orders").doc(orderId); const snap = await transaction.get(ref); const order = snap.data();
    if (!snap.exists || !order?.inventoryReserved) return;
    const lines = order.items as { productId: string; quantity: number }[]; const productRefs = lines.map(line => db.collection("products").doc(line.productId)); const products = productRefs.length ? await transaction.getAll(...productRefs) : [];
    lines.forEach((line, index) => { const productRef = productRefs[index]!; if (products[index]?.data()?.trackInventory) { transaction.update(productRef, { stock: FieldValue.increment(line.quantity) }); transaction.set(db.collection("inventoryLogs").doc(), { productId: line.productId, delta: line.quantity, reason, orderId, createdAt: FieldValue.serverTimestamp() }); } });
    transaction.update(ref, { inventoryReserved: false, status: "cancelled", paymentStatus: order.paymentStatus === "succeeded" ? order.paymentStatus : "failed", updatedAt: FieldValue.serverTimestamp() });
  });
}

export const verifyRazorpayPayment = onCall({ secrets: [razorpaySecret] }, async request => {
  checkAppCheck(request.app); if (!request.auth) throw new HttpsError("unauthenticated", "Sign in required");
  const input = z.object({ orderId: z.string(), razorpayOrderId: z.string(), paymentId: z.string(), signature: z.string() }).parse(request.data);
  const order = await db.collection("orders").doc(input.orderId).get(); if (!order.exists || order.data()?.uid !== request.auth.uid) throw new HttpsError("permission-denied", "Order access denied");
  const expected = razorpayCallbackSignature(razorpaySecret.value(), input.razorpayOrderId, input.paymentId);
  if (!safeEqual(input.signature, expected)) throw new HttpsError("permission-denied", "Invalid payment signature");
  const payment = await db.collection("payments").where("orderId", "==", input.orderId).where("providerOrderId", "==", input.razorpayOrderId).limit(1).get(); if (payment.empty) throw new HttpsError("failed-precondition", "Payment order mismatch");
  await markSucceeded(input.orderId, input.paymentId); return { ok: true };
});

export const completeEmulatorPayment = onCall(async request => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in required");
  if (allowEmulator.value() !== "true" || process.env.FUNCTIONS_EMULATOR !== "true") throw new HttpsError("permission-denied", "Only available in the Firebase emulator");
  const { orderId } = z.object({ orderId: z.string() }).parse(request.data); const order = await db.collection("orders").doc(orderId).get();
  if (!order.exists || order.data()?.uid !== request.auth.uid || order.data()?.paymentProvider !== "emulator") throw new HttpsError("permission-denied", "Order access denied");
  await markSucceeded(orderId, `emulator-${Date.now()}`); return { ok: true };
});

export const razorpayWebhook = onRequest({ secrets: [razorpayWebhookSecret] }, async (request, response) => {
  try {
    const signature = request.header("x-razorpay-signature") || ""; const expected = createHmac("sha256", razorpayWebhookSecret.value()).update(request.rawBody).digest("hex");
    if (!safeEqual(signature, expected)) { response.status(400).json({ error: "Invalid signature" }); return; }
    const event = request.body as { event?: string; id?: string; payload?: { payment?: { entity?: { id?: string; order_id?: string; status?: string } } } };
    const paymentEntity = event.payload?.payment?.entity; if (!event.event || !paymentEntity?.id || !paymentEntity.order_id) { response.status(400).json({ error: "Unsupported event" }); return; }
    const eventRef = db.collection("paymentEvents").doc(`razorpay-${event.id || `${paymentEntity.id}-${event.event}`}`);
    const duplicate = await db.runTransaction(async transaction => { const snap = await transaction.get(eventRef); if (snap.exists) return true; transaction.create(eventRef, { provider: "razorpay", event: event.event, receivedAt: FieldValue.serverTimestamp() }); return false; });
    if (duplicate) { response.json({ ok: true, duplicate: true }); return; }
    const payments = await db.collection("payments").where("providerOrderId", "==", paymentEntity.order_id).limit(1).get(); if (payments.empty) throw new Error("Unknown provider order");
    const orderId = payments.docs[0]!.data().orderId as string;
    if (event.event === "payment.captured") await markSucceeded(orderId, paymentEntity.id);
    if (event.event === "payment.failed") { await payments.docs[0]!.ref.update({ status: "failed", updatedAt: FieldValue.serverTimestamp() }); await releaseReservation(orderId, "payment_failed"); }
    await eventRef.update({ processedAt: FieldValue.serverTimestamp(), orderId }); response.json({ ok: true });
  } catch { response.status(500).json({ error: "Webhook processing failed" }); }
});

export const requestOrderAction = onCall(async request => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in required"); const input = z.object({ orderId: z.string(), action: z.enum(["cancellation", "return"]) }).parse(request.data); const ref = db.collection("orders").doc(input.orderId);
  await db.runTransaction(async transaction => { const snap = await transaction.get(ref); const order = snap.data(); if (!snap.exists || order?.uid !== request.auth!.uid) throw new HttpsError("permission-denied", "Order access denied"); if (input.action === "return") { if (order.status !== "delivered") throw new HttpsError("failed-precondition", "Only delivered orders can be returned"); transaction.update(ref, { returnStatus: "requested", updatedAt: FieldValue.serverTimestamp() }); } else if (order.status === "payment_pending") { /* releaseReservation performs the final cancellation write */ } else { if (!["confirmed", "processing"].includes(order.status)) throw new HttpsError("failed-precondition", "Order cannot be cancelled"); transaction.update(ref, { cancellationStatus: "requested", updatedAt: FieldValue.serverTimestamp() }); } });
  if (input.action === "cancellation") { const current = await ref.get(); if (current.data()?.status === "payment_pending") await releaseReservation(input.orderId, "unpaid_order_cancelled"); }
  return { ok: true };
});

export const submitEnquiry = onCall(async request => {
  checkAppCheck(request.app); const input = z.object({ name: z.string().trim().min(2).max(120), email: z.string().email().max(200), phone: z.string().max(20).optional(), topic: z.string().min(1).max(100), message: z.string().trim().min(10).max(5000) }).parse(request.data);
  const ref = await db.collection("enquiries").add({ ...input, uid: request.auth?.uid || null, status: "new", createdAt: new Date().toISOString() }); return { id: ref.id };
});
export const subscribeNewsletter = onCall(async request => {
  checkAppCheck(request.app); const { email } = z.object({ email: z.string().email().max(200) }).parse(request.data); const id = createHmac("sha256", process.env.NEWSLETTER_HASH_KEY || "magentapress-local-newsletter").update(email.toLowerCase()).digest("hex"); await db.collection("newsletterSubscriptions").doc(id).set({ email: email.toLowerCase(), uid: request.auth?.uid || null, updatedAt: FieldValue.serverTimestamp() }, { merge: true }); return { ok: true };
});

export const maintainSearchTokens = onDocumentWritten("products/{id}", async event => {
  const after = event.data?.after.data(); if (!after) return; const source = [after.title, after.author, after.language, after.series, after.isbn10, after.isbn13, after.sku, after.productCode].filter(Boolean).join(" ").toLowerCase(); const tokens = new Set<string>(); for (const word of source.split(/[^a-z0-9]+/)) { for (let end = 2; end <= Math.min(word.length, 24); end++) tokens.add(word.slice(0, end)); } const searchTokens = [...tokens].slice(0, 1000); if (JSON.stringify(after.searchTokens) !== JSON.stringify(searchTokens)) await event.data!.after.ref.update({ searchTokens });
});

export const orderNotifications = onDocumentUpdated("orders/{id}", async event => {
  const before = event.data?.before.data(); const after = event.data?.after.data(); if (!before || !after || before.status === after.status) return;
  await db.collection("notifications").add({ uid: after.uid, orderId: event.params.id, title: `Order ${after.status.replaceAll("_", " ")}`, readAt: null, createdAt: FieldValue.serverTimestamp() });
  const user = await db.collection("users").doc(after.uid).get(); const tokens = user.data()?.fcmTokens; if (Array.isArray(tokens) && tokens.length) await getMessaging().sendEachForMulticast({ tokens: tokens.slice(0, 500), notification: { title: "MagentaPress order update", body: `Order ${event.params.id}: ${after.status.replaceAll("_", " ")}` }, data: { orderId: event.params.id } });
});

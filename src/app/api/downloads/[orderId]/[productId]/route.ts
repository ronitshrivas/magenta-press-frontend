import { FieldValue } from "firebase-admin/firestore";
import { getFirebaseAdmin } from "@/lib/firebase/admin";
import { adminError, requireUser } from "@/lib/server/auth";
import type { Order, Product } from "@/types";
export const runtime = "nodejs";
export async function POST(request: Request, { params }: { params: Promise<{ orderId: string; productId: string }> }) {
  try {
    const user = await requireUser(request); const { orderId, productId } = await params; const { db } = getFirebaseAdmin();
    const [orderSnap, productSnap] = await Promise.all([db.collection("orders").doc(orderId).get(), db.collection("products").doc(productId).get()]);
    if (!orderSnap.exists || !productSnap.exists) return Response.json({ error: "Not found" }, { status: 404 });
    const order = { id: orderSnap.id, ...orderSnap.data() } as Order; const product = { id: productSnap.id, ...productSnap.data() } as Product & { digitalStoragePath?: string };
    if (order.uid !== user.uid || order.paymentStatus !== "succeeded" || !order.items.some(item => item.productId === productId && item.type !== "physical_book")) return Response.json({ error: "FORBIDDEN" }, { status: 403 });
    const storagePath = product.digitalStoragePath;
    if (!storagePath || !storagePath.startsWith("private-purchases/") || storagePath.includes("..")) return Response.json({ error: "Digital file is not configured" }, { status: 404 });
    const ticket = db.collection("downloads").doc(); await ticket.set({ uid: user.uid, orderId, productId, storagePath, expiresAt: Date.now() + 60_000, usedAt: null, createdAt: FieldValue.serverTimestamp() });
    return Response.json({ url: `/api/downloads/ticket/${ticket.id}`, expiresInSeconds: 60 }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return adminError(error); }
}

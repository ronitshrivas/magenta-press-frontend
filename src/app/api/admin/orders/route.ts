import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { getFirebaseAdmin } from "@/lib/firebase/admin";
import { adminError, requireAdmin } from "@/lib/server/auth";
import { writeAudit } from "@/lib/server/audit";
import { canTransitionOrder } from "@/lib/commerce";
import type { Order, OrderStatus } from "@/types";

export const runtime = "nodejs";
const patchSchema = z.object({ id: z.string().min(1), patch: z.object({ status: z.enum(["payment_pending", "confirmed", "processing", "shipped", "delivered", "cancelled"]).optional(), trackingCode: z.string().max(100).optional(), cancellationStatus: z.enum(["requested", "approved", "rejected"]).optional(), returnStatus: z.enum(["requested", "approved", "rejected"]).optional() }).strict() });
export async function GET(request: Request) {
  try { await requireAdmin(request, "orders"); const snapshot = await getFirebaseAdmin().db.collection("orders").orderBy("createdAt", "desc").limit(200).get(); return Response.json(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })), { headers: { "Cache-Control": "private, no-store" } }); } catch (error) { return adminError(error); }
}
export async function PATCH(request: Request) {
  try {
    const actor = await requireAdmin(request, "orders"); const parsed = patchSchema.safeParse(await request.json()); if (!parsed.success) return Response.json({ error: "Invalid order update" }, { status: 422 });
    const { db } = getFirebaseAdmin(); const ref = db.collection("orders").doc(parsed.data.id);
    await db.runTransaction(async transaction => {
      const snap = await transaction.get(ref); if (!snap.exists) throw new Error("NOT_FOUND"); const order = { id: snap.id, ...snap.data() } as Order;
      const nextStatus = parsed.data.patch.status;
      if (nextStatus && !canTransitionOrder(order.status, nextStatus)) throw new Error("INVALID_TRANSITION");
      if (nextStatus === "confirmed" && order.paymentStatus !== "succeeded") throw new Error("PAYMENT_REQUIRED");
      const reserved = order as Order & { inventoryReserved?: boolean };
      const productRefs = nextStatus === "cancelled" && reserved.inventoryReserved ? order.items.map(item => db.collection("products").doc(item.productId)) : [];
      const productSnaps = productRefs.length ? await transaction.getAll(...productRefs) : [];
      productSnaps.forEach((product, index) => { if (product.data()?.trackInventory) { const line = order.items[index]!; transaction.update(productRefs[index]!, { stock: FieldValue.increment(line.quantity) }); transaction.set(db.collection("inventoryLogs").doc(), { productId: line.productId, delta: line.quantity, reason: "admin_cancellation", orderId: order.id, actor: actor.uid, createdAt: FieldValue.serverTimestamp() }); } });
      transaction.update(ref, { ...parsed.data.patch, ...(nextStatus === "cancelled" && reserved.inventoryReserved ? { inventoryReserved: false } : {}), updatedAt: FieldValue.serverTimestamp(), statusHistory: FieldValue.arrayUnion({ from: order.status, to: nextStatus || order.status, actor: actor.uid, at: new Date().toISOString() }) });
    });
    await writeAudit(actor.uid, "order.updated", `orders/${parsed.data.id}`, { fields: Object.keys(parsed.data.patch).join(",") });
    return Response.json({ ok: true });
  } catch (error) { if (error instanceof Error && ["NOT_FOUND", "INVALID_TRANSITION", "PAYMENT_REQUIRED"].includes(error.message)) return Response.json({ error: error.message }, { status: 409 }); return adminError(error); }
}

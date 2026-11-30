import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { getFirebaseAdmin } from "@/lib/firebase/admin";
import { adminError, requireAdmin } from "@/lib/server/auth";
import { writeAudit } from "@/lib/server/audit";
export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    const actor = await requireAdmin(request, "products"); const parsed = z.object({ productId: z.string().min(1), quantity: z.number().int().nonnegative().max(1000000) }).safeParse(await request.json()); if (!parsed.success) return Response.json({ error: "Invalid inventory quantity" }, { status: 422 });
    const { db } = getFirebaseAdmin(); const productRef = db.collection("products").doc(parsed.data.productId); const logRef = db.collection("inventoryLogs").doc();
    await db.runTransaction(async transaction => { const snap = await transaction.get(productRef); if (!snap.exists) throw new Error("NOT_FOUND"); const previous = snap.data()?.trackInventory ? snap.data()?.stock || 0 : 0; transaction.update(productRef, { stock: parsed.data.quantity, trackInventory: true, updatedAt: FieldValue.serverTimestamp() }); transaction.set(logRef, { productId: parsed.data.productId, previous, quantity: parsed.data.quantity, delta: parsed.data.quantity - previous, actor: actor.uid, reason: "admin_adjustment", createdAt: FieldValue.serverTimestamp() }); });
    await writeAudit(actor.uid, "inventory.adjusted", `products/${parsed.data.productId}`, { quantity: parsed.data.quantity }); return Response.json({ ok: true });
  } catch (error) { return adminError(error); }
}

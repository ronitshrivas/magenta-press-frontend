import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { getFirebaseAdmin } from "@/lib/firebase/admin";
import { adminError, requireAdmin } from "@/lib/server/auth";
import { writeAudit } from "@/lib/server/audit";

export const runtime = "nodejs";
const schema = z.object({
  id: z.string().min(1).max(100), slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), title: z.string().trim().min(1).max(300),
  shortDescription: z.string().max(1500), description: z.string().max(20000), author: z.string().trim().min(1).max(200), publisher: z.string().max(200),
  isbn10: z.string().max(20).nullable(), isbn13: z.string().max(20).nullable(), edition: z.string().max(100).nullable(), pages: z.number().int().positive().nullable(), binding: z.string().max(100).nullable(),
  type: z.enum(["physical_book", "ebook", "audiobook", "dvd", "cd", "usb", "digital"]), category: z.string().min(1), categoryPath: z.array(z.string()).max(10), collection: z.string().max(200), series: z.string().max(200), seriesCode: z.string().max(100), language: z.string().min(1).max(80), currency: z.literal("INR"), price: z.number().nonnegative(), priceMinor: z.number().int().nonnegative(), mrp: z.number().nonnegative().nullable(), sku: z.string().max(100), productCode: z.string().max(100), availability: z.enum(["available", "unavailable", "preorder"]), stock: z.number().int().nonnegative().nullable(), trackInventory: z.boolean(), shippingNote: z.string().max(500), sourceImages: z.array(z.string()).max(10), image: z.string().min(1).max(2048), images: z.array(z.string()).max(10), editions: z.array(z.object({ id: z.string(), slug: z.string(), title: z.string(), language: z.string() })).max(50), status: z.enum(["published", "draft", "deleted"]), featured: z.boolean(), searchText: z.string().max(10000), sourceUrl: z.string().max(2048), digitalStoragePath: z.string().max(500).optional()
});
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try { await requireAdmin(request, "products"); const { id } = await params; const snap = await getFirebaseAdmin().db.collection("products").doc(id).get(); if (!snap.exists) return Response.json({ error: "Not found" }, { status: 404 }); return Response.json({ id: snap.id, ...snap.data() }); } catch (error) { return adminError(error); }
}
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const actor = await requireAdmin(request, "products"); const { id } = await params;
    const parsed = schema.safeParse(await request.json()); if (!parsed.success || parsed.data.id !== id) return Response.json({ error: "Invalid product record" }, { status: 422 });
    if (parsed.data.digitalStoragePath && (!parsed.data.digitalStoragePath.startsWith("private-purchases/") || parsed.data.digitalStoragePath.includes(".."))) return Response.json({ error: "Invalid digital storage path" }, { status: 422 });
    const { db } = getFirebaseAdmin(); const ref = db.collection("products").doc(id); const existing = await ref.get();
    await ref.set({ ...parsed.data, createdAt: existing.data()?.createdAt || FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    await writeAudit(actor.uid, "product.saved", `products/${id}`, { title: parsed.data.title, status: parsed.data.status });
    return Response.json({ ok: true });
  } catch (error) { return adminError(error); }
}
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try { const actor = await requireAdmin(request, "products"); const { id } = await params; await getFirebaseAdmin().db.collection("products").doc(id).set({ status: "deleted", deletedAt: FieldValue.serverTimestamp() }, { merge: true }); await writeAudit(actor.uid, "product.unpublished", `products/${id}`); return Response.json({ ok: true }); } catch (error) { return adminError(error); }
}

import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { getFirebaseAdmin } from "@/lib/firebase/admin";
import { adminError, requireAdmin } from "@/lib/server/auth";
import { writeAudit } from "@/lib/server/audit";
export const runtime = "nodejs";
const category = z.object({ id: z.string().min(1), name: z.string().trim().min(1).max(100), slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), description: z.string().max(1000), productCount: z.number().int().nonnegative(), status: z.enum(["published", "deleted"]).optional(), order: z.number().int().nonnegative().optional(), sourceStatus: z.string().optional(), sourceUrl: z.string().optional() });
const cms = z.object({ announcement: z.string().max(300), heroEyebrow: z.string().max(150), heroTitle: z.string().max(200), heroBody: z.string().max(1000), featuredProductIds: z.array(z.string()).max(8) });
const page = z.object({ slug: z.string().regex(/^[a-z0-9-]+$/), title: z.string().trim().min(1).max(200), content: z.string().max(50000), shortDescription: z.string().max(1000), sourceUrl: z.string().max(2048) });
const shipping = z.object({ baseRateMinor: z.number().int().nonnegative(), freeShippingThresholdMinor: z.number().int().positive().nullable(), serviceablePincodes: z.array(z.string().regex(/^\d{6}$/)).max(10000), deliveryEstimate: z.string().max(500), previewAcceptAnySixDigitPin: z.literal(false) });
export async function POST(request: Request) {
  try {
    const body = await request.json() as { kind?: string; value?: unknown }; const kind = body.kind;
    const actor = await requireAdmin(request, kind === "shipping" ? "settings" : "content"); const { db } = getFirebaseAdmin();
    if (kind === "category") { const value = category.parse(body.value); await db.collection("categories").doc(value.id).set({ ...value, updatedAt: FieldValue.serverTimestamp() }, { merge: true }); }
    else if (kind === "deleteCategory") { const value = category.parse(body.value); const products = await db.collection("products").where("category", "==", value.slug).where("status", "==", "published").limit(1).get(); if (!products.empty) return Response.json({ error: "Category still contains published products" }, { status: 409 }); await db.collection("categories").doc(value.id).set({ status: "deleted", updatedAt: FieldValue.serverTimestamp() }, { merge: true }); }
    else if (kind === "cms") { const value = cms.parse(body.value); await db.collection("settings").doc("store").set({ cms: value, updatedAt: FieldValue.serverTimestamp() }, { merge: true }); }
    else if (kind === "page") { const value = page.parse(body.value); await db.collection("pages").doc(value.slug).set({ ...value, status: "published", updatedAt: FieldValue.serverTimestamp() }, { merge: true }); }
    else if (kind === "shipping") { const value = shipping.parse(body.value); await db.collection("settings").doc("shipping-public").set(value, { merge: true }); }
    else return Response.json({ error: "Unknown content operation" }, { status: 400 });
    await writeAudit(actor.uid, `content.${kind}`, String(kind)); return Response.json({ ok: true });
  } catch (error) { return adminError(error); }
}

import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { getFirebaseAdmin } from "@/lib/firebase/admin";
import { adminError, requireAdmin } from "@/lib/server/auth";
import { writeAudit } from "@/lib/server/audit";
import type { AdminRole } from "@/types";
export const runtime = "nodejs";
export async function GET(request: Request) {
  try { await requireAdmin(request, "customers"); const { db, auth } = getFirebaseAdmin(); const snapshot = await db.collection("users").orderBy("createdAt", "desc").limit(200).get(); const customers = await Promise.all(snapshot.docs.map(async doc => { const data = doc.data(); const account = await auth.getUser(doc.id); return { uid: doc.id, email: data.email || account.email || "", displayName: data.displayName || account.displayName || "Reader", phone: data.phone || account.phoneNumber || undefined, role: account.customClaims?.role as AdminRole | undefined }; })); return Response.json(customers, { headers: { "Cache-Control": "private, no-store" } }); } catch (error) { return adminError(error); }
}
export async function POST(request: Request) {
  try {
    const actor = await requireAdmin(request, "roles"); const parsed = z.object({ uid: z.string().min(1).max(128), role: z.enum(["super_admin", "admin", "product_manager", "order_manager", "content_manager"]).nullable() }).safeParse(await request.json()); if (!parsed.success) return Response.json({ error: "Invalid role assignment" }, { status: 422 });
    if (actor.uid === parsed.data.uid && actor.role === "super_admin" && parsed.data.role !== "super_admin") return Response.json({ error: "You cannot remove your own Super Admin role" }, { status: 409 });
    const { auth, db } = getFirebaseAdmin(); const target = await auth.getUser(parsed.data.uid); const claims = { ...target.customClaims }; delete claims.role; delete claims.superAdmin; if (parsed.data.role) claims.role = parsed.data.role; await auth.setCustomUserClaims(parsed.data.uid, claims); await db.collection("adminUsers").doc(parsed.data.uid).set({ uid: parsed.data.uid, email: target.email || "", role: parsed.data.role, updatedBy: actor.uid, updatedAt: FieldValue.serverTimestamp() }, { merge: true }); await writeAudit(actor.uid, "role.updated", `users/${parsed.data.uid}`, { role: parsed.data.role || "customer" }); return Response.json({ ok: true, message: "Role saved. The user must refresh their ID token before it takes effect." });
  } catch (error) { return adminError(error); }
}

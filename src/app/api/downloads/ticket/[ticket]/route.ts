import { getFirebaseAdmin } from "@/lib/firebase/admin";
export const runtime = "nodejs";
export async function GET(_request: Request, { params }: { params: Promise<{ ticket: string }> }) {
  try {
    const { ticket: id } = await params; const { db } = getFirebaseAdmin(); const ref = db.collection("downloads").doc(id);
    const data = await db.runTransaction(async transaction => { const snap = await transaction.get(ref); const value = snap.data(); if (!snap.exists || !value || value.usedAt || typeof value.expiresAt !== "number" || value.expiresAt < Date.now()) return null; transaction.update(ref, { usedAt: Date.now() }); return value; });
    if (!data) return new Response("Download ticket is invalid, used or expired.", { status: 403 });
    const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "magentapress-local";
    const bucketName = process.env.FIREBASE_STORAGE_BUCKET || process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || `${projectId}.appspot.com`;
    const file = getFirebaseAdmin().storage.bucket(bucketName).file(data.storagePath); const [metadata] = await file.getMetadata();
    if (metadata.size && Number(metadata.size) > 250 * 1024 * 1024) return new Response("File exceeds download limit", { status: 413 });
    const [buffer] = await file.download(); const name = String(data.productId).replace(/[^a-z0-9_-]/gi, "-");
    return new Response(new Uint8Array(buffer), { headers: { "Content-Type": metadata.contentType || "application/octet-stream", "Content-Length": String(buffer.length), "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
  } catch { return new Response("Download could not be completed", { status: 500 }); }
}

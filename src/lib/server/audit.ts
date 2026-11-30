import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { getFirebaseAdmin } from "@/lib/firebase/admin";

export async function writeAudit(actor: string, action: string, entity: string, metadata: Record<string, string | number | boolean | null> = {}) {
  const { db } = getFirebaseAdmin();
  await db.collection("auditLogs").add({ actor, action, entity, metadata, createdAt: FieldValue.serverTimestamp() });
}

export function boundedText(value: unknown, max = 5000) {
  return typeof value === "string" ? value.slice(0, max) : "";
}

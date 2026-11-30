import { FieldValue } from "firebase-admin/firestore";
import { getFirebaseAdmin } from "../src/lib/firebase/admin-core";
import type { AdminRole } from "../src/types";

const roles: AdminRole[] = ["super_admin", "admin", "product_manager", "order_manager", "content_manager"];
async function main() {
  const [email, requested] = process.argv.slice(2); if (!email || !requested || !roles.includes(requested as AdminRole)) throw new Error(`Usage: npm run admin:role -- user@example.com ${roles.join("|")}`);
  if (!process.env.FIREBASE_AUTH_EMULATOR_HOST && process.env.ALLOW_PRODUCTION_ROLE_CHANGE !== "yes") throw new Error("Production role changes require ALLOW_PRODUCTION_ROLE_CHANGE=yes and an explicit owner-approved environment.");
  const { auth, db } = getFirebaseAdmin(); const user = await auth.getUserByEmail(email); const claims: Record<string, unknown> = { ...user.customClaims, role: requested as AdminRole }; delete claims.superAdmin;
  await auth.setCustomUserClaims(user.uid, claims); await db.collection("adminUsers").doc(user.uid).set({ uid: user.uid, email: user.email, role: requested, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  console.log(`Assigned ${requested} to ${email}. Existing sessions must refresh their ID token.`);
}
main().catch(error => { console.error(error); process.exitCode = 1; });

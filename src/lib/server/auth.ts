import "server-only";
import { getFirebaseAdmin } from "@/lib/firebase/admin";
import type { AdminRole } from "@/types";

const privileges: Record<AdminRole, string[]> = {
  super_admin: ["products", "orders", "content", "customers", "settings", "roles"],
  admin: ["products", "orders", "content", "customers", "settings"],
  product_manager: ["products"],
  order_manager: ["orders", "customers"],
  content_manager: ["content", "products"]
};

export async function requireAdmin(request: Request, capability: string) {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) throw new Error("UNAUTHORIZED");
  const { auth } = getFirebaseAdmin();
  const token = await auth.verifyIdToken(authorization.slice(7));
  const role = token.role as AdminRole | undefined;
  if (!role || (!token.superAdmin && !privileges[role]?.includes(capability))) throw new Error("FORBIDDEN");
  return { uid: token.uid, role };
}

export async function requireUser(request: Request) {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) throw new Error("UNAUTHORIZED");
  const { auth } = getFirebaseAdmin();
  const token = await auth.verifyIdToken(authorization.slice(7));
  return { uid: token.uid, email: token.email || "", role: token.role as AdminRole | undefined };
}

export function adminError(error: unknown) {
  const message = error instanceof Error ? error.message : "Request failed";
  const status = message === "UNAUTHORIZED" ? 401 : message === "FORBIDDEN" ? 403 : 400;
  return Response.json({ error: status === 400 ? "Request could not be completed" : message }, { status });
}

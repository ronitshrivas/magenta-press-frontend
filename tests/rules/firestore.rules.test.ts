import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, it } from "vitest";
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";

let env: RulesTestEnvironment;
beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: "magentapress-rules", firestore: { rules: readFileSync("firestore.rules", "utf8") } });
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore();
    await setDoc(doc(db, "products/public"), { status: "published" });
    await setDoc(doc(db, "products/draft"), { status: "draft" });
    await setDoc(doc(db, "orders/a"), { uid: "alice" });
    await setDoc(doc(db, "notifications/a"), { uid: "alice", message: "Order confirmed", readAt: null });
    await setDoc(doc(db, "downloads/ticket"), { uid: "alice", storagePath: "private-purchases/book/file.pdf" });
  });
});
afterAll(async () => { await env.cleanup(); });
describe("Firestore default-deny and ownership", () => {
  it("allows published products but hides drafts from visitors", async () => { const db = env.unauthenticatedContext().firestore(); await assertSucceeds(getDoc(doc(db, "products/public"))); await assertFails(getDoc(doc(db, "products/draft"))); });
  it("prevents cross-user carts and arbitrary order writes", async () => { const alice = env.authenticatedContext("alice").firestore(); await assertSucceeds(setDoc(doc(alice, "carts/alice"), { items: [] })); await assertFails(setDoc(doc(alice, "carts/bob"), { items: [] })); await assertFails(setDoc(doc(alice, "orders/new"), { uid: "alice", totalMinor: 1 })); });
  it("allows owners but not other customers to read an order", async () => { await assertSucceeds(getDoc(doc(env.authenticatedContext("alice").firestore(), "orders/a"))); await assertFails(getDoc(doc(env.authenticatedContext("bob").firestore(), "orders/a"))); });
  it("accepts product manager writes but never client financial records", async () => { const manager = env.authenticatedContext("manager", { role: "product_manager" }).firestore(); await assertSucceeds(setDoc(doc(manager, "products/managed"), { status: "published" })); await assertFails(setDoc(doc(manager, "payments/fake"), { status: "succeeded" })); });
  it("does not let a client assign itself an admin role", async () => { const alice = env.authenticatedContext("alice").firestore(); await assertFails(setDoc(doc(alice, "users/alice"), { email: "alice@example.com", role: "super_admin" })); });
  it("lets owners read notifications and update only readAt", async () => {
    const alice = env.authenticatedContext("alice").firestore();
    const notification = doc(alice, "notifications/a");
    await assertSucceeds(getDoc(notification));
    await assertSucceeds(updateDoc(notification, { readAt: new Date() }));
    await assertFails(updateDoc(notification, { message: "Changed by client" }));
    await assertFails(getDoc(doc(env.authenticatedContext("bob").firestore(), "notifications/a")));
  });
  it("keeps download tickets and private Storage paths server-only", async () => {
    await assertFails(getDoc(doc(env.authenticatedContext("alice").firestore(), "downloads/ticket")));
    await assertFails(getDoc(doc(env.authenticatedContext("admin", { role: "admin" }).firestore(), "downloads/ticket")));
  });
  it("retains explicit legacy super-admin claim compatibility", async () => {
    const legacyAdmin = env.authenticatedContext("legacy", { superAdmin: true }).firestore();
    await assertSucceeds(setDoc(doc(legacyAdmin, "products/legacy-managed"), { status: "published" }));
  });
});

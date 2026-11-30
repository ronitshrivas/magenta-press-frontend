import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, it } from "vitest";
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { getBytes, ref, uploadBytes } from "firebase/storage";
let env: RulesTestEnvironment;
beforeAll(async () => { env = await initializeTestEnvironment({ projectId: "magentapress-storage-rules", storage: { rules: readFileSync("storage.rules", "utf8") } }); await env.withSecurityRulesDisabled(async context => { await uploadBytes(ref(context.storage(), "private-purchases/book/file.pdf"), new Uint8Array([1, 2, 3])); }); });
afterAll(async () => { await env.cleanup(); });
describe("Storage access boundaries", () => {
  it("denies direct private purchase reads even for a signed-in customer", async () => { await assertFails(getBytes(ref(env.authenticatedContext("alice").storage(), "private-purchases/book/file.pdf"))); });
  it("validates public product uploads and administrator claims", async () => { const admin = env.authenticatedContext("admin", { role: "product_manager" }).storage(); await assertSucceeds(uploadBytes(ref(admin, "product-images/test.webp"), new Uint8Array([1]), { contentType: "image/webp" })); await assertFails(uploadBytes(ref(admin, "product-images/test.pdf"), new Uint8Array([1]), { contentType: "application/pdf" })); await assertFails(uploadBytes(ref(env.authenticatedContext("alice").storage(), "product-images/test.webp"), new Uint8Array([1]), { contentType: "image/webp" })); });
  it("retains explicit legacy super-admin claim compatibility", async () => { const legacyAdmin = env.authenticatedContext("legacy", { superAdmin: true }).storage(); await assertSucceeds(uploadBytes(ref(legacyAdmin, "product-images/legacy.webp"), new Uint8Array([1]), { contentType: "image/webp" })); });
});

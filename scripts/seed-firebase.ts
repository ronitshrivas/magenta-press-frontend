import { readFile } from "node:fs/promises";
import { FieldValue } from "firebase-admin/firestore";
import { getFirebaseAdmin } from "../src/lib/firebase/admin-core";
import { defaultCms, defaultShipping } from "../src/lib/defaults";
import type { Category, ContentPage, Product } from "../src/types";

async function readJson<T>(name: string): Promise<T> { return JSON.parse(await readFile(new URL(`../research/data/${name}`, import.meta.url), "utf8")) as T; }
async function main() {
  if (!process.env.FIRESTORE_EMULATOR_HOST && process.env.SEED_PRODUCTION !== "I_UNDERSTAND_PRODUCTION_SEED") throw new Error("Refusing to seed without Firestore emulator. For an intentional production migration set SEED_PRODUCTION=I_UNDERSTAND_PRODUCTION_SEED.");
  const [products, categories, pages] = await Promise.all([readJson<Product[]>("products.json"), readJson<Category[]>("categories.json"), readJson<ContentPage[]>("pages.json")]);
  const { db } = getFirebaseAdmin();
  for (let start = 0; start < products.length; start += 100) { const batch = db.batch(); for (const product of products.slice(start, start + 100)) batch.set(db.collection("products").doc(product.id), { ...product, migratedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() }, { merge: true }); await batch.commit(); }
  const batch = db.batch();
  for (const category of categories) batch.set(db.collection("categories").doc(category.id), { ...category, status: category.status || "published", updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  for (const page of pages) batch.set(db.collection("pages").doc(page.slug), { ...page, status: "published", updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  batch.set(db.collection("settings").doc("store"), { cms: defaultCms, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  batch.set(db.collection("settings").doc("shipping-public"), { ...defaultShipping, previewAcceptAnySixDigitPin: Boolean(process.env.FIRESTORE_EMULATOR_HOST) }, { merge: true });
  await batch.commit(); console.log(`Seeded ${products.length} products, ${categories.length} categories and ${pages.length} pages.`);
}
main().catch(error => { console.error(error); process.exitCode = 1; });

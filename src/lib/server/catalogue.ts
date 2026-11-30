import "server-only";
import rawProducts from "../../../research/data/products.json";
import rawCategories from "../../../research/data/categories.json";
import rawPages from "../../../research/data/pages.json";
import type { Category, ContentPage, Product } from "@/types";
import { toSummary } from "@/lib/commerce";
import { getFirebaseAdmin } from "@/lib/firebase/admin";

const products = rawProducts as unknown as Product[];
const categories = rawCategories as unknown as Category[];
const pages = rawPages as unknown as ContentPage[];
const firebaseMode = () => process.env.NEXT_PUBLIC_DATA_MODE === "firebase";

function serialize(value: unknown): unknown {
  if (!value || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map(serialize);
  if ("_seconds" in value && "_nanoseconds" in value) {
    return new Date((value as { _seconds: number })._seconds * 1000).toISOString();
  }
  return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, serialize(entry)]));
}

export async function getProducts(): Promise<Product[]> {
  if (!firebaseMode()) return products;
  const { db } = getFirebaseAdmin();
  const snapshot = await db.collection("products").where("status", "==", "published").get();
  return snapshot.docs.map(doc => serialize({ id: doc.id, ...doc.data() }) as Product);
}

export async function getProductSummaries() {
  return (await getProducts()).map(toSummary);
}

export async function getProduct(slug: string) {
  if (!firebaseMode()) return products.find(product => product.slug === slug) || null;
  const { db } = getFirebaseAdmin();
  const snapshot = await db.collection("products").where("slug", "==", slug).where("status", "==", "published").limit(1).get();
  return snapshot.empty ? null : (serialize({ id: snapshot.docs[0].id, ...snapshot.docs[0].data() }) as Product);
}

export async function getCategories(): Promise<Category[]> {
  if (!firebaseMode()) return categories;
  const { db } = getFirebaseAdmin();
  const snapshot = await db.collection("categories").get();
  const orderOf = (category: Category) => typeof (category as Category & { order?: number }).order === "number" ? (category as Category & { order?: number }).order! : 999;
  return snapshot.docs
    .map(doc => serialize({ id: doc.id, ...doc.data() }) as Category)
    .sort((a, b) => orderOf(a) - orderOf(b) || a.name.localeCompare(b.name));
}

export async function getPages(): Promise<ContentPage[]> {
  if (!firebaseMode()) return pages;
  const { db } = getFirebaseAdmin();
  const snapshot = await db.collection("pages").where("status", "==", "published").get();
  return snapshot.docs.map(doc => serialize({ slug: doc.id, ...doc.data() }) as ContentPage);
}

export async function getPage(slug: string) {
  return (await getPages()).find(page => page.slug === slug) || null;
}

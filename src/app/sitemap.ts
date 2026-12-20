import type { MetadataRoute } from "next";
import { getCategories, getNewsPosts, getPages, getProducts } from "@/lib/server/catalogue";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const [products, categories, pages, news] = await Promise.all([getProducts(), getCategories(), getPages(), getNewsPosts(1, 100).catch(() => null)]);
  const fixed = ["", "/bookstores", "/news", "/enquiry"];
  return [...fixed.map(path => ({ url: `${base}${path}`, changeFrequency: path === "" ? "daily" as const : "monthly" as const })), ...categories.filter(item => item.status !== "deleted").map(category => ({ url: `${base}/shop/${category.slug}`, changeFrequency: "weekly" as const })), ...products.map(product => ({ url: `${base}/${product.slug}`, lastModified: new Date("2026-11-24"), changeFrequency: "weekly" as const })), ...pages.map(page => ({ url: `${base}/page/${page.slug}`, changeFrequency: "monthly" as const })), ...(news?.items ?? []).map(post => ({ url: `${base}/news/${post.slug}`, ...(post.publishedAt ? { lastModified: new Date(post.publishedAt) } : {}), changeFrequency: "monthly" as const }))];
}

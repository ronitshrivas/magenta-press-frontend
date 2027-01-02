import "server-only";

import rawProducts from "../../../research/data/products.json";
import rawCategories from "../../../research/data/categories.json";
import rawPages from "../../../research/data/pages.json";
import type { Category, CmsSettings, ContentPage, NewsPost, NewsPostSummary, PagedResult, Product, ProductSummary } from "@/types";
import { loadPricedCatalogue, toSummary } from "@/lib/commerce";
import { backendPublicFetch } from "@/lib/server/backend";
import { defaultCms } from "@/lib/defaults";

// Bundled snapshots keep the storefront renderable if the API is unreachable; the
// .NET backend is the source of truth whenever it responds.
const fallbackProducts = rawProducts as unknown as Product[];
const fallbackCategories = rawCategories as unknown as Category[];
const fallbackPages = rawPages as unknown as ContentPage[];

function warn(scope: string, error: unknown) {
  console.warn(`[catalogue] ${scope}: falling back to bundled data (${error instanceof Error ? error.message : "unavailable"})`);
}

export async function getProducts(): Promise<Product[]> {
  // The public API exposes full records per slug; the list endpoint serves summaries.
  // Bundled data carries the complete records for build-time generation and fallback.
  return fallbackProducts.filter(product => product.status !== "deleted");
}

export async function getProductSummaries(): Promise<ProductSummary[]> {
  try {
    return await loadPricedCatalogue(path => backendPublicFetch<PagedResult<ProductSummary>>(path));
  } catch (error) {
    warn("summaries", error);
    return (await getProducts()).map(toSummary);
  }
}

export async function getLatestBooks(): Promise<ProductSummary[] | null> {
  try {
    const page = await backendPublicFetch<PagedResult<ProductSummary>>("books?sort=newest&page=1&pageSize=3&currency=INR");
    return page.items;
  } catch (error) {
    console.warn("[catalogue] Newest books unavailable, using catalogue order", error instanceof Error ? error.message : "");
    return null;
  }
}

export async function getProduct(slug: string): Promise<Product | null> {
  try {
    return await backendPublicFetch<Product>(`books/${encodeURIComponent(slug)}`);
  } catch (error) {
    warn(`product ${slug}`, error);
    return fallbackProducts.find(product => product.slug === slug && product.status === "published") || null;
  }
}

export async function getCategories(): Promise<Category[]> {
  try {
    return await backendPublicFetch<Category[]>("categories");
  } catch (error) {
    warn("categories", error);
    return fallbackCategories;
  }
}

export async function getPages(): Promise<ContentPage[]> {
  const overrides = new Map<string, ContentPage>();
  try {
    for (const page of await backendPublicFetch<ContentPage[]>("content/pages")) overrides.set(page.slug, page);
  } catch (error) {
    warn("pages", error);
  }
  // Backend wins where it has a page; bundled content fills the rest (the API does
  // not seed pages until an admin saves them).
  return fallbackPages.map(page => overrides.get(page.slug) || page)
    .concat([...overrides.values()].filter(page => !fallbackPages.some(item => item.slug === page.slug)));
}

export async function getPage(slug: string): Promise<ContentPage | null> {
  try {
    return await backendPublicFetch<ContentPage>(`content/pages/${encodeURIComponent(slug)}`);
  } catch {
    return fallbackPages.find(page => page.slug === slug) || null;
  }
}

export async function getCms(): Promise<CmsSettings> {
  try {
    const cms = await backendPublicFetch<CmsSettings & { id?: number }>("content/home");
    return {
      announcement: cms.announcement ?? defaultCms.announcement,
      heroEyebrow: cms.heroEyebrow ?? defaultCms.heroEyebrow,
      heroTitle: cms.heroTitle ?? defaultCms.heroTitle,
      heroBody: cms.heroBody ?? defaultCms.heroBody,
      featuredProductIds: cms.featuredProductIds ?? []
    };
  } catch (error) {
    warn("cms", error);
    return defaultCms;
  }
}

export async function getNewsPosts(page = 1, pageSize = 12): Promise<PagedResult<NewsPostSummary>> {
  return backendPublicFetch<PagedResult<NewsPostSummary>>(`news?page=${page}&pageSize=${pageSize}`);
}

export async function getNewsPost(slug: string): Promise<NewsPost | null> {
  try {
    return await backendPublicFetch<NewsPost>(`news/${encodeURIComponent(slug)}`);
  } catch {
    return null;
  }
}

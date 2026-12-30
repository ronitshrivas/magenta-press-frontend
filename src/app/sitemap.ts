import type { MetadataRoute } from "next";
import { SITE_URL, absoluteUrl } from "@/lib/seo";
import { getCategories, getNewsPosts, getPages, getProducts } from "@/lib/server/catalogue";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categories, pages, news] = await Promise.all([
    getProducts(),
    getCategories(),
    getPages(),
    getNewsPosts(1, 100).catch(() => null),
  ]);

  const fixed = ["/", "/shop/books", "/bookstores", "/news", "/enquiry"];
  const categoryUrls = categories
    .filter(item => item.status !== "deleted" && item.slug !== "books")
    .map(category => ({
      url: absoluteUrl(`/shop/${category.slug}`, SITE_URL),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    }));

  return [
    ...fixed.map(path => ({
      url: absoluteUrl(path, SITE_URL),
      changeFrequency: path === "/" ? ("daily" as const) : ("weekly" as const),
      priority: path === "/" ? 1 : 0.8,
    })),
    ...categoryUrls,
    ...products.map(product => ({
      url: absoluteUrl(`/${product.slug}`, SITE_URL),
      changeFrequency: "weekly" as const,
      priority: 0.9,
    })),
    ...pages.map(page => ({
      url: absoluteUrl(`/page/${page.slug}`, SITE_URL),
      ...(page.updatedAt ? { lastModified: new Date(page.updatedAt) } : {}),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    ...(news?.items ?? []).map(post => ({
      url: absoluteUrl(`/news/${post.slug}`, SITE_URL),
      ...(post.publishedAt ? { lastModified: new Date(post.publishedAt) } : {}),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}

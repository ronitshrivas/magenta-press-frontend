import { cookies } from "next/headers";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReadingRoom } from "@/components/ReadingRoom";
import {
  DEFAULT_OG_IMAGE,
  DEFAULT_SEO_KEYWORDS,
  SITE_NAME,
  absoluteUrl,
  mergeKeywords,
  truncateDescription,
} from "@/lib/seo";
import { getCategories } from "@/lib/server/catalogue";

type Search = Promise<Record<string, string | string[] | undefined>>;
const value = (input: string | string[] | undefined) => Array.isArray(input) ? input[0] || "" : input || "";
// The permanent Books link also works before a store has configured its categories.
async function getShopCategory(slug: string) {
  const category = (await getCategories()).find(item => item.slug === slug);
  return category ?? (slug === "books" ? {
    id: "books", slug, name: "Books", description: "Explore official MagentaPress books by Sri M and selected authors across 15 languages and editions.", productCount: 0
  } : undefined);
}

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }): Promise<Metadata> {
  const { category: slug } = await params;
  const category = await getShopCategory(slug);
  if (!category) return { title: "Category not found", robots: { index: false, follow: false } };

  const description = truncateDescription(
    category.description || `Browse ${category.name} from MagentaPress across languages and editions.`
  );
  const canonicalPath = `/shop/${category.slug}`;
  return {
    title: category.name,
    description,
    keywords: mergeKeywords([category.name, `${category.name} Sri M`, `${category.name} MagentaPress`], DEFAULT_SEO_KEYWORDS),
    alternates: { canonical: canonicalPath },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: `${category.name} | MagentaPress`,
      description,
      url: absoluteUrl(canonicalPath),
      images: [{ url: absoluteUrl(DEFAULT_OG_IMAGE), alt: `${category.name} — MagentaPress` }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${category.name} | MagentaPress`,
      description,
      images: [absoluteUrl(DEFAULT_OG_IMAGE)],
    },
  };
}

export default async function CategoryPage({ params, searchParams }: { params: Promise<{ category: string }>; searchParams: Search }) {
  const [{ category: slug }, search, preferences] = await Promise.all([params, searchParams, cookies()]);
  const category = await getShopCategory(slug);
  if (!category) notFound();
  return <div className="rr-page min-h-screen"><div className="shell section-space pt-4 md:pt-6"><ReadingRoom initialView={preferences.get("magentapress-view")?.value} category={category} initialQuery={value(search.q)} initialLanguage={value(search.language)} initialAvailability={value(search.availability)} initialPrice={value(search.price)} initialSeries={value(search.series)} initialSort={value(search.sort) || "popular"} initialPage={Number(value(search.page)) || 1} /></div></div>;
}

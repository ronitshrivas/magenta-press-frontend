import type { Metadata } from "next";
import { NewsFeed } from "@/components/NewsFeed";
import { DEFAULT_OG_IMAGE, DEFAULT_SEO_KEYWORDS, SITE_NAME, absoluteUrl, mergeKeywords } from "@/lib/seo";
import { getNewsPosts } from "@/lib/server/catalogue";

export const dynamic = "force-dynamic";

const newsDescription = "Dispatches, new book releases, events, reflections, and essays from MagentaPress and Sri M.";

export const metadata: Metadata = {
  title: "News & Stories",
  description: newsDescription,
  keywords: mergeKeywords(
    ["MagentaPress news", "Sri M events", "book launches", "spiritual essays", "The Satsang Foundation updates"],
    DEFAULT_SEO_KEYWORDS
  ),
  alternates: { canonical: "/news" },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: "News & Stories | MagentaPress",
    description: newsDescription,
    url: absoluteUrl("/news"),
    images: [{ url: absoluteUrl(DEFAULT_OG_IMAGE), alt: "MagentaPress News & Stories" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "News & Stories | MagentaPress",
    description: newsDescription,
    images: [absoluteUrl(DEFAULT_OG_IMAGE)],
  },
  robots: { index: true, follow: true },
};

export default async function NewsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const params = await searchParams;
  const parsedPage = Number.parseInt(params.page ?? "1", 10);
  const currentPage = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  let items = [] as Awaited<ReturnType<typeof getNewsPosts>>["items"];
  let totalPages = 1;
  let totalItems = 0;
  let unavailable = false;

  try {
    const result = await getNewsPosts(currentPage, 10);
    items = result.items;
    totalPages = Math.max(1, result.totalPages || 1);
    totalItems = result.totalItems ?? result.items.length;
  } catch {
    unavailable = true;
  }

  return (
    <NewsFeed
      items={items}
      unavailable={unavailable}
      page={currentPage}
      totalPages={totalPages}
      totalItems={totalItems}
    />
  );
}

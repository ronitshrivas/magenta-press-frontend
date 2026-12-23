import type { Metadata } from "next";
import { NewsFeed } from "@/components/NewsFeed";
import { getNewsPosts } from "@/lib/server/catalogue";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "News & Stories",
  description: "Dispatches, new releases, events, and essays from MagentaPress.",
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

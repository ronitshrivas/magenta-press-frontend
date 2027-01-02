import type { Metadata } from "next";
import { HomeExperience } from "@/components/HomeExperience";
import { DEFAULT_OG_IMAGE, DEFAULT_SEO_KEYWORDS, SITE_NAME, SITE_URL, absoluteUrl } from "@/lib/seo";
import { getLatestBooks, getNewsPosts } from "@/lib/server/catalogue";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "MagentaPress — Spiritual Books by Sri M & Living Wisdom",
  description:
    "Shop official MagentaPress books by Sri M across 15 languages — Apprenticed to a Himalayan Master, The Journey Continues, yoga, meditation, Vedanta, e-books, and audiobooks.",
  keywords: [...DEFAULT_SEO_KEYWORDS],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: "MagentaPress — Spiritual Books by Sri M & Living Wisdom",
    description:
      "Official MagentaPress bookstore featuring books by Sri M and selected authors across 15 languages.",
    url: SITE_URL,
    images: [{ url: absoluteUrl(DEFAULT_OG_IMAGE), alt: "MagentaPress books and living wisdom" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "MagentaPress — Spiritual Books by Sri M & Living Wisdom",
    description: "Official MagentaPress bookstore featuring books by Sri M across 15 languages.",
    images: [absoluteUrl(DEFAULT_OG_IMAGE)],
  },
};

export default async function HomePage() {
  const [news, latestBooks] = await Promise.all([
    getNewsPosts(1, 3).then(result => result.items).catch(() => []),
    getLatestBooks(),
  ]);
  return <HomeExperience news={news} latestBooks={latestBooks} />;
}

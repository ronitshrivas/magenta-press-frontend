import type { Metadata } from "next";
import { BookstoreMap } from "@/components/BookstoreMap";
import { DEFAULT_OG_IMAGE, DEFAULT_SEO_KEYWORDS, SITE_NAME, absoluteUrl, mergeKeywords } from "@/lib/seo";

const description =
  "Find MagentaPress and Sri M books in bookstores across India — Delhi, Mumbai, Rishikesh, Gujarat, and Maharashtra.";

export const metadata: Metadata = {
  title: "Bookstores",
  description,
  keywords: mergeKeywords(
    ["MagentaPress bookstores", "where to buy Sri M books", "bookstores India", "spiritual bookstores Delhi Mumbai"],
    DEFAULT_SEO_KEYWORDS
  ),
  alternates: { canonical: "/bookstores" },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: "Bookstores | MagentaPress",
    description,
    url: absoluteUrl("/bookstores"),
    images: [{ url: absoluteUrl(DEFAULT_OG_IMAGE), alt: "MagentaPress bookstores across India" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Bookstores | MagentaPress",
    description,
    images: [absoluteUrl(DEFAULT_OG_IMAGE)],
  },
};

export default function BookstoresPage() {
  return <BookstoreMap />;
}

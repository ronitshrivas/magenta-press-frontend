import type { Metadata } from "next";
import { EnquiryForm } from "@/components/EnquiryForm";
import { DEFAULT_OG_IMAGE, DEFAULT_SEO_KEYWORDS, SITE_NAME, absoluteUrl, mergeKeywords } from "@/lib/seo";

const description =
  "Contact MagentaPress for book orders, wholesale & bulk purchases, distribution enquiries, editorial questions, and digital editions.";

export const metadata: Metadata = {
  title: "Enquiry",
  description,
  keywords: mergeKeywords(
    ["contact MagentaPress", "bulk book orders", "wholesale spiritual books", "MagentaPress distribution"],
    DEFAULT_SEO_KEYWORDS
  ),
  alternates: { canonical: "/enquiry" },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: "Enquiry | MagentaPress",
    description,
    url: absoluteUrl("/enquiry"),
    images: [{ url: absoluteUrl(DEFAULT_OG_IMAGE), alt: "Contact MagentaPress" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Enquiry | MagentaPress",
    description,
    images: [absoluteUrl(DEFAULT_OG_IMAGE)],
  },
};

export default async function EnquiryPage({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  return <EnquiryForm initialTopic={(await searchParams).topic || "General enquiry"} />;
}

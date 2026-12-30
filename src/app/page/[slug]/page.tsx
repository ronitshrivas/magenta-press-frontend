import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContentPageView } from "@/components/ContentPageView";
import {
  DEFAULT_OG_IMAGE,
  DEFAULT_SEO_KEYWORDS,
  SITE_NAME,
  SRI_M_OG_IMAGE,
  absoluteUrl,
  mergeKeywords,
  truncateDescription,
} from "@/lib/seo";
import { getPage, getPages } from "@/lib/server/catalogue";

export async function generateStaticParams() {
  return (await getPages()).map(page => ({ slug: page.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const page = await getPage((await params).slug);
  if (!page) return { title: "Page not found", robots: { index: false, follow: false } };

  const canonicalPath = `/page/${page.slug}`;
  const description = truncateDescription(
    page.shortDescription || page.content || `${page.title} — MagentaPress.`
  );
  const ogImage = absoluteUrl(
    page.slug === "about-sri-m" || page.slug === "about" ? SRI_M_OG_IMAGE : DEFAULT_OG_IMAGE
  );

  return {
    title: page.title,
    description,
    keywords: mergeKeywords([page.title, "MagentaPress", page.slug.replaceAll("-", " ")], DEFAULT_SEO_KEYWORDS),
    alternates: { canonical: canonicalPath },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: `${page.title} | MagentaPress`,
      description,
      url: absoluteUrl(canonicalPath),
      images: [{ url: ogImage, alt: page.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${page.title} | MagentaPress`,
      description,
      images: [ogImage],
    },
  };
}

export default async function InformationPage({ params }: { params: Promise<{ slug: string }> }) {
  const page = await getPage((await params).slug);
  if (!page) notFound();
  return <ContentPageView initialPage={page} />;
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetail } from "@/components/ProductDetail";
import { getProduct, getProducts, getProductSummaries } from "@/lib/server/catalogue";
import { formatMoney } from "@/lib/commerce";
import { coverUrl } from "@/lib/image-url";
import {
  DEFAULT_SEO_KEYWORDS,
  SITE_NAME,
  absoluteUrl,
  mergeKeywords,
  safeJsonLd,
  truncateDescription,
} from "@/lib/seo";

export async function generateStaticParams() {
  return (await getProducts()).map(product => ({ slug: product.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  if (!product) return { title: "Book not found", robots: { index: false, follow: false } };

  const cover = absoluteUrl(coverUrl(product));
  const canonicalPath = `/${product.slug}`;
  const description = truncateDescription(
    product.shortDescription ||
      product.description ||
      `${product.title} by ${product.author} (${product.language}) — published by MagentaPress.`
  );
  const keywords = mergeKeywords(
    [
      product.title,
      product.author,
      `${product.title} ${product.language}`,
      `${product.author} books`,
      product.series,
      product.language ? `${product.language} spiritual books` : null,
      product.publisher,
      product.isbn13,
      product.isbn10,
      product.binding,
    ],
    DEFAULT_SEO_KEYWORDS
  );

  return {
    title: product.title,
    description,
    keywords,
    alternates: { canonical: canonicalPath },
    openGraph: {
      type: "book",
      siteName: SITE_NAME,
      title: `${product.title} — ${product.author}`,
      description,
      url: absoluteUrl(canonicalPath),
      authors: product.author ? [product.author] : undefined,
      isbn: product.isbn13 || product.isbn10 || undefined,
      images: [{ url: cover, alt: `${product.title} cover` }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${product.title} — ${product.author}`,
      description,
      images: [cover],
    },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const product = await getProduct((await params).slug);
  if (!product) notFound();

  const all = await getProductSummaries();
  const related = all
    .filter(item => item.id !== product.id && (item.series === product.series || item.language === product.language))
    .slice(0, 4);

  const cover = absoluteUrl(coverUrl(product));
  const productUrl = absoluteUrl(`/${product.slug}`);
  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "Book",
      name: product.title,
      url: productUrl,
      author: { "@type": "Person", name: product.author },
      publisher: { "@type": "Organization", name: product.publisher || SITE_NAME },
      inLanguage: product.language,
      isbn: product.isbn13 || product.isbn10 || undefined,
      numberOfPages: product.pages || undefined,
      bookFormat: product.type === "ebook"
        ? "https://schema.org/EBook"
        : product.type === "audiobook"
          ? "https://schema.org/AudiobookFormat"
          : undefined,
      description: truncateDescription(product.shortDescription || product.description, 300) || undefined,
      image: [cover],
      offers: {
        "@type": "Offer",
        url: productUrl,
        priceCurrency: product.currency || "INR",
        price: (product.priceMinor / 100).toFixed(2),
        availability: product.availability === "available"
          ? "https://schema.org/InStock"
          : product.availability === "preorder"
            ? "https://schema.org/PreOrder"
            : "https://schema.org/OutOfStock",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
        { "@type": "ListItem", position: 2, name: "Books", item: absoluteUrl("/shop/books") },
        { "@type": "ListItem", position: 3, name: product.title, item: productUrl },
      ],
    },
  ];

  return (
    <>
      <ProductDetail product={product} related={related} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(structuredData) }}
      />
      <span className="sr-only">Price {formatMoney(product.priceMinor, product.currency)}</span>
    </>
  );
}

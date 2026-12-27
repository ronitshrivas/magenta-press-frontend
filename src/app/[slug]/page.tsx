import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetail } from "@/components/ProductDetail";
import { getProduct, getProducts, getProductSummaries } from "@/lib/server/catalogue";
import { formatMoney } from "@/lib/commerce";
import { imageUrl } from "@/lib/image-url";

export async function generateStaticParams() { return (await getProducts()).map(product => ({ slug: product.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  if (!product) return {};
  return { title: product.title, description: product.shortDescription || `${product.title} by ${product.author}.`, alternates: { canonical: `/${product.slug}` }, openGraph: { title: product.title, description: product.shortDescription || undefined, images: [{ url: imageUrl(product.image), alt: product.title }] } };
}
export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const product = await getProduct((await params).slug);
  if (!product) notFound();
  const all = await getProductSummaries();
  const related = all.filter(item => item.id !== product.id && (item.series === product.series || item.language === product.language)).slice(0, 4);
  const structured = { "@context": "https://schema.org", "@type": "Book", name: product.title, author: { "@type": "Person", name: product.author }, inLanguage: product.language, isbn: product.isbn13 || product.isbn10 || undefined, numberOfPages: product.pages || undefined, image: imageUrl(product.image), offers: { "@type": "Offer", priceCurrency: product.currency, price: (product.priceMinor / 100).toFixed(2), availability: product.availability === "available" ? "https://schema.org/InStock" : "https://schema.org/OutOfStock" } };
  return <><ProductDetail product={product} related={related} /><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structured).replace(/</g, "\\u003c") }} /><span className="sr-only">Price {formatMoney(product.priceMinor, product.currency)}</span></>;
}

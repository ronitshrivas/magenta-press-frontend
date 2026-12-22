import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReadingRoom } from "@/components/ReadingRoom";
import { getCategories } from "@/lib/server/catalogue";

type Search = Promise<Record<string, string | string[] | undefined>>;
const value = (input: string | string[] | undefined) => Array.isArray(input) ? input[0] || "" : input || "";
export async function generateStaticParams() { return (await getCategories()).map(category => ({ category: category.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ category: string }> }): Promise<Metadata> {
  const { category: slug } = await params;
  const category = (await getCategories()).find(item => item.slug === slug);
  return category ? { title: category.name, description: category.description, alternates: { canonical: `/shop/${category.slug}` } } : {};
}
export default async function CategoryPage({ params, searchParams }: { params: Promise<{ category: string }>; searchParams: Search }) {
  const [{ category: slug }, search] = await Promise.all([params, searchParams]);
  const category = (await getCategories()).find(item => item.slug === slug);
  if (!category) notFound();
  return <div className="rr-page min-h-screen"><div className="shell section-space pt-10 md:pt-14"><ReadingRoom category={category} initialQuery={value(search.q)} initialLanguage={value(search.language)} initialAvailability={value(search.availability)} initialPrice={value(search.price)} initialSeries={value(search.series)} initialSort={value(search.sort) || "popular"} initialPage={Number(value(search.page)) || 1} /></div></div>;
}

import type { Metadata } from "next";
import { CatalogueExperience } from "@/components/CatalogueExperience";

export const metadata: Metadata = {
  title: "Search",
  description: "Search MagentaPress books by title, author, language, ISBN or product code.",
  robots: { index: false, follow: true },
};

export default async function SearchPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const search = await searchParams;
  const value = (key: string) => { const item = search[key]; return Array.isArray(item) ? item[0] || "" : item || ""; };
  return <CatalogueExperience key={value("q")} searchPage initialQuery={value("q")} initialLanguage={value("language")} initialAvailability={value("availability")} initialSort={value("sort") || "popular"} />;
}

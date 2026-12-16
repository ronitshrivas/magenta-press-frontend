"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, BookOpen, Globe, Tablet } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import type { ContentPage } from "@/types";
import { imageUrl } from "@/lib/image-url";

const STORES: Record<string, string> = {
  USA: "amazon.com",
  UK: "amazon.co.uk",
  Germany: "amazon.de",
  France: "amazon.fr",
  Italy: "amazon.it",
  Spain: "amazon.es",
};

function kindleSearch(country: string, title: string) {
  return `https://www.${STORES[country]}/s?k=${encodeURIComponent(`${title} Sri M kindle`)}`;
}

export function EbooksPageView({ page }: { page: ContentPage }) {
  const { products } = useStore();
  const paragraphs = page.content.split("\n").filter(Boolean);
  const intro = paragraphs[0];
  const entries: { title: string; countries: string[] }[] = [];
  paragraphs.slice(1).forEach(text => {
    if (STORES[text]) {
      entries[entries.length - 1]?.countries.push(text);
    } else {
      entries.push({ title: text, countries: [] });
    }
  });

  const coverFor = (title: string) => {
    if (title === "KINDLE Editions") return products.find(product => product.title.includes("Apprenticed"))?.image;
    const key = title.split(":")[0];
    return products.find(product => product.title.includes(key))?.image;
  };

  return <article>
    <section className="border-b border-line bg-surface">
      <div className="shell py-12 text-center md:py-16">
        <p className="eyebrow text-action">MagentaPress · Digital library</p>
        <h1 className="editorial-title mx-auto mt-4 max-w-2xl text-5xl md:text-6xl">{page.title}</h1>
        <p className="mx-auto mt-5 max-w-xl text-lg leading-8 muted">{intro}</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-sm muted">
          <span className="flex items-center gap-2"><Tablet size={17} className="text-action" />Kindle editions</span>
          <span className="flex items-center gap-2"><Globe size={17} className="text-action" />Six international stores</span>
          <span className="flex items-center gap-2"><BookOpen size={17} className="text-action" />Read on any device</span>
        </div>
      </div>
    </section>

    <section className="shell section-space">
      <div className="space-y-8">
        {entries.map(entry => {
          const cover = coverFor(entry.title);
          const title = entry.title === "KINDLE Editions" ? "Sri M on Kindle — the complete collection" : entry.title;
          const query = entry.title === "KINDLE Editions" ? "Sri M" : entry.title;
          return <div key={entry.title} className="grid gap-6 border border-line bg-paper p-6 sm:grid-cols-[110px_1fr] md:p-8">
            <div className="relative mx-auto aspect-[3/4] w-28 bg-surface sm:w-full">
              {cover ? <Image src={imageUrl(cover)} alt={`${title} cover`} fill sizes="110px" className="object-contain" /> : <BookOpen className="absolute inset-0 m-auto muted" size={30} />}
            </div>
            <div>
              <h2 className="editorial-title max-w-2xl text-2xl leading-snug md:text-3xl">{title}</h2>
              <p className="mt-2 text-sm muted">Kindle edition · available on Amazon in your region</p>
              <div className="mt-5 flex flex-wrap gap-2">
                {entry.countries.map(country => <a key={country} href={kindleSearch(country, query)} target="_blank" rel="noreferrer" className="group inline-flex min-h-11 items-center gap-2 border border-line px-4 text-sm transition-colors hover:border-action hover:text-action">
                  {country}<ArrowUpRight size={14} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>)}
              </div>
            </div>
          </div>;
        })}
      </div>
      <div className="mt-10 flex flex-col items-start justify-between gap-5 border border-line bg-surface p-6 md:flex-row md:items-center">
        <p className="max-w-xl text-sm leading-7">Store links open on Amazon in the selected country. Prefer print? Explore paperbacks, hardcovers and translations in the main catalogue.</p>
        <Link href="/shop/books" className="button button-primary shrink-0">Browse print books</Link>
      </div>
    </section>
  </article>;
}

"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Search, SlidersHorizontal, X } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { ProductCard } from "@/components/ProductCard";
import { filterProducts, formatMoney, searchProducts } from "@/lib/commerce";
import type { Availability, Category } from "@/types";

interface Props {
  category?: Category;
  searchPage?: boolean;
  initialQuery?: string;
  initialLanguage?: string;
  initialAvailability?: string;
  initialSort?: string;
  initialPage?: number;
}
const pageSize = 12;

export function CatalogueExperience({ category, searchPage = false, initialQuery = "", initialLanguage = "", initialAvailability = "", initialSort = "popular", initialPage = 1 }: Props) {
  const { products, currency } = useStore();
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [language, setLanguage] = useState(initialLanguage);
  const [availability, setAvailability] = useState(initialAvailability as Availability | "");
  const [sort, setSort] = useState(initialSort);
  const [page, setPage] = useState(initialPage);
  const [maxPrice, setMaxPrice] = useState(0);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const languages = [...new Set(products.map(product => product.language))].sort();
  const base = useMemo(() => category ? products.filter(product => product.category === category.slug) : products, [category, products]);
  const maxAvailablePrice = Math.ceil(Math.max(0, ...base.map(product => product.priceMinor)) / 100);
  const filtered = useMemo(() => filterProducts(searchProducts(base, query), {
    language: language || undefined,
    availability: availability || undefined,
    maxPriceMinor: maxPrice ? maxPrice * 100 : undefined,
    sort: sort as "popular" | "newest" | "price-asc" | "price-desc"
  }), [base, query, language, availability, sort, maxPrice]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const syncUrl = (next: { q?: string; language?: string; availability?: string; sort?: string }) => {
    const params = new URLSearchParams();
    const merged = { q: query.trim(), language, availability, sort, ...next };
    if (merged.q) params.set("q", merged.q);
    if (merged.language) params.set("language", merged.language);
    if (merged.availability) params.set("availability", merged.availability);
    if (merged.sort && merged.sort !== "popular") params.set("sort", merged.sort);
    const suffix = params.toString();
    router.replace(`${window.location.pathname}${suffix ? `?${suffix}` : ""}`, { scroll: false });
  };
  const change = (key: "language" | "availability" | "sort", value: string) => {
    if (key === "language") setLanguage(value);
    if (key === "availability") setAvailability(value as Availability | "");
    if (key === "sort") setSort(value);
    setPage(1); syncUrl({ [key]: value });
  };
  const reset = () => { setQuery(""); setLanguage(""); setAvailability(""); setSort("popular"); setMaxPrice(0); setPage(1); router.replace(window.location.pathname); };
  const activeCount = [language, availability, maxPrice ? "price" : ""].filter(Boolean).length;
  const heading = searchPage ? (initialQuery ? `Results for “${initialQuery}”` : "Search the collection") : category?.name || "Collection";
  const description = searchPage ? "Search by title, author, language, series, ISBN or product code." : category?.description;

  return <div className="shell collection section-space pt-10 md:pt-14">
    <div className="press">
      <p className="eyebrow">{searchPage ? "Find a publication" : "The collection"}</p>
      <h1 className="max-w-4xl">{category?.slug === "books" ? "All books" : heading}</h1>
      {description && <p className="mt-5 max-w-2xl muted">{description}</p>}
    </div>
    <form className="flex flex-col gap-3 py-6 sm:flex-row" onSubmit={event => { event.preventDefault(); setPage(1); syncUrl({ q: query.trim() }); }}>
      <label className="relative flex-1"><span className="sr-only">Search this collection</span><Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 muted" /><input className="input pl-11" value={query} onChange={event => setQuery(event.target.value)} placeholder="Title, author, language or ISBN…" /></label>
      <button className="button button-primary" type="submit">Search</button>
    </form>
    <button className="button button-secondary mb-6 w-full lg:hidden" onClick={() => setFiltersOpen(value => !value)} aria-expanded={filtersOpen}><SlidersHorizontal size={16} />Filters{activeCount ? ` (${activeCount})` : ""}</button>
    <div className="grid gap-10 lg:grid-cols-[220px_1fr]">
      <aside className={`${filtersOpen ? "block" : "hidden"} border-y border-line py-6 lg:block lg:border-t-0 lg:pt-0`} aria-label="Catalogue filters">
        <div className="mb-7 flex items-center justify-between"><h2 className="font-medium">Filter by</h2>{activeCount > 0 && <button onClick={reset} className="text-xs text-action">Clear filters</button>}</div>
        <div className="space-y-7">
          <div><label className="label" htmlFor="language">Language</label><select id="language" className="input" value={language} onChange={event => change("language", event.target.value)}><option value="">All languages</option>{languages.map(item => <option key={item}>{item}</option>)}</select></div>
          <fieldset><legend className="label">Availability</legend>{[["", "All titles"], ["available", "Available"], ["unavailable", "Out of stock"], ["preorder", "Pre-order"]].map(([value, label]) => <label key={label} className="flex min-h-11 cursor-pointer items-center gap-3 text-sm"><input type="radio" name="availability" checked={availability === value} onChange={() => change("availability", value)} className="h-4 w-4 accent-[var(--action)]" />{label}</label>)}</fieldset>
          {maxAvailablePrice > 0 && <div><div className="flex items-center justify-between"><label htmlFor="price" className="label">Maximum price</label>{maxPrice > 0 && <span className="text-xs muted">{formatMoney(maxPrice * 100, currency)}</span>}</div><input id="price" type="range" min="0" max={maxAvailablePrice} step={currency === "USD" ? 1 : 50} value={maxPrice || maxAvailablePrice} onChange={event => { const value = Number(event.target.value); setMaxPrice(value === maxAvailablePrice ? 0 : value); setPage(1); }} className="mt-3 w-full accent-[var(--action)]" /><div className="flex justify-between text-[11px] muted"><span>Any</span><span>{formatMoney(maxAvailablePrice * 100, currency)}</span></div></div>}
        </div>
      </aside>
      <div className="min-w-0">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4"><p className="text-sm muted" aria-live="polite">{filtered.length} {filtered.length === 1 ? "title" : "titles"}{category?.sourceStatus && <span> · {category.sourceStatus}</span>}</p><label className="flex min-w-0 max-w-full items-center gap-3 text-sm"><span className="muted">Sort</span><select value={sort} onChange={event => change("sort", event.target.value)} className="min-h-11 max-w-full border-b border-line bg-transparent pr-6 outline-none focus:border-action"><option value="popular">Popular</option><option value="newest">Newest</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option></select></label></div>
        {visible.length ? <div className="grid grid-cols-2 gap-x-4 gap-y-8 xl:gap-x-6 md:grid-cols-3 xl:grid-cols-4">{visible.map(product => <ProductCard key={product.id} product={product} />)}</div> : <div className="border-y border-line py-16 text-center"><Search size={28} className="mx-auto muted" /><h2 className="editorial-title mt-5 text-3xl">No titles match these filters.</h2><p className="mx-auto mt-3 max-w-md text-sm muted">Try another language or availability, or clear your search. Empty categories are not filled with sample products.</p><button onClick={reset} className="button button-secondary mt-6"><X size={15} />Clear filters</button></div>}
        {totalPages > 1 && <nav className="mt-10 flex items-center justify-center gap-2" aria-label="Catalogue pages"><button className="icon-button" disabled={safePage === 1} onClick={() => { setPage(safePage - 1); window.scrollTo({ top: 0, behavior: "smooth" }); }} aria-label="Previous page"><ArrowLeft size={17} /></button><span className="flex min-h-11 items-center px-3 text-sm sm:hidden">Page {safePage} of {totalPages}</span><div className="hidden items-center gap-2 sm:flex">{Array.from({ length: totalPages }, (_, index) => index + 1).map(number => <button key={number} className={`h-11 min-w-11 px-3 text-sm ${number === safePage ? "bg-[#701B3F] text-paper" : "border border-line hover:bg-surface"}`} aria-current={number === safePage ? "page" : undefined} onClick={() => { setPage(number); window.scrollTo({ top: 0, behavior: "smooth" }); }}>{number}</button>)}</div><button className="icon-button" disabled={safePage === totalPages} onClick={() => { setPage(safePage + 1); window.scrollTo({ top: 0, behavior: "smooth" }); }} aria-label="Next page"><ArrowRight size={17} /></button></nav>}
      </div>
    </div>
  </div>;
}

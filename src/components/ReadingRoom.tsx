"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { ComponentType, CSSProperties, useEffect, useId, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Search, ShoppingBag, ChevronDown, SlidersHorizontal, X } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { ProductCard } from "./ProductCard";
import { coverUrl } from "@/lib/image-url";
import { filterProducts, hasPrice, formatProductPrice, formatMoney, searchProducts } from "@/lib/commerce";
import type { Availability, Category, ProductSummary } from "@/types";

const SPINE_COLORS = ["#721b3c", "#263e37", "#9a583b", "#353149", "#7b3130", "#4a5a68", "#7b6136", "#442d3a"];
const VIEWS = ["spines", "covers", "grid", "list"] as const;
type View = (typeof VIEWS)[number];
const pageSize = 36;
const DEFAULT_ASPECT = 0.72;

const USD_RANGES = [
  { id: "under-5", label: "Under $5", min: 0, max: 500 },
  { id: "5-10", label: "$5 to $10", min: 500, max: 1000 },
  { id: "10-20", label: "$10 to $20", min: 1000, max: 2000 },
  { id: "above-20", label: "$20 & above", min: 2000, max: Infinity }
];
const PRICE_RANGES = [
  { id: "under-250", label: "Under ₹250", min: 0, max: 25000 },
  { id: "250-500", label: "₹250 – ₹500", min: 25000, max: 50000 },
  { id: "500-1000", label: "₹500 – ₹1,000", min: 50000, max: 100000 },
  { id: "above-1000", label: "₹1,000 & above", min: 100000, max: Number.POSITIVE_INFINITY }
] as const;

type FacetKey = "language" | "availability" | "price" | "series";
type Facets = Record<FacetKey, string>;
type FilterChange = Partial<Facets & { q: string; sort: string }>;
type FilterOption = { value: string; label: string };

const EMPTY_FACETS: Facets = { language: "", availability: "", price: "", series: "" };
const FACET_KEYS: FacetKey[] = ["language", "price", "availability", "series"];
const FACET_LABELS: Record<FacetKey, string> = {
  language: "Language", price: "Price", availability: "Availability", series: "Series"
};
const AVAILABILITY_OPTIONS: FilterOption[] = [
  { value: "", label: "All titles" },
  { value: "available", label: "In stock" },
  { value: "unavailable", label: "Out of stock" },
  { value: "preorder", label: "Pre-order" }
];
const SORT_OPTIONS: FilterOption[] = [
  { value: "popular", label: "Popular" },
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" }
];

function CatalogueSelect({ label, value, options, onChange, isFiltered = false, className = "" }: {
  label: string; value: string; options: FilterOption[]; onChange: (value: string) => void;
  isFiltered?: boolean; className?: string;
}) {
  return <label className={`rr-catalogue-field ${isFiltered ? "is-filtered" : ""} ${className}`}>
    <span className="rr-catalogue-label">{label}</span>
    <span className="rr-catalogue-select-wrap">
      <select className="rr-catalogue-select" value={value} onChange={event => onChange(event.target.value)}>
        {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      <ChevronDown size={16} strokeWidth={1.7} aria-hidden="true" />
    </span>
  </label>;
}

function CatalogueChecks({ label, value, options, onToggle, onClear }: {
  label: string; value: string; options: FilterOption[];
  onToggle: (value: string) => void; onClear: () => void;
}) {
  const selected = value ? value.split(",") : [];
  return <fieldset className="rr-catalogue-check-group">
    <div className="rr-catalogue-check-heading"><legend>{label}</legend>{selected.length > 0 && <button type="button" onClick={onClear}>Clear</button>}</div>
    <div className="rr-catalogue-check-options">
      {options.filter(option => option.value).map(option => <label className="rr-catalogue-check" key={option.value}>
        <input type="checkbox" checked={selected.includes(option.value)} onChange={() => onToggle(option.value)} />
        <span>{option.label}</span>
      </label>)}
    </div>
  </fieldset>;
}

function catalogueResults(base: ProductSummary[], query: string, facets: Facets, sort: string) {
  const result = filterProducts(searchProducts(base, query), {
    language: undefined,
    sort: sort as "popular" | "newest" | "price-asc" | "price-desc"
  });
  const availabilities = facets.availability ? facets.availability.split(",") as Availability[] : [];
  const availabilityFiltered = availabilities.length ? result.filter(product => availabilities.includes(product.availability)) : result;
  const languages = facets.language ? facets.language.split(",") : [];
  const languageFiltered = languages.length ? availabilityFiltered.filter(product => languages.includes(product.language)) : availabilityFiltered;
  const ranges = facets.price ? facets.price.split(",").map(id => (base[0]?.currency === "USD" ? USD_RANGES : PRICE_RANGES).find(item => item.id === id)).filter(Boolean) : [];
  const priced = ranges.length ? languageFiltered.filter(product => hasPrice(product) && ranges.some(range => range && product.priceMinor >= range.min && product.priceMinor < range.max)) : languageFiltered;
  const selectedSeries = facets.series ? facets.series.split(",") : [];
  return selectedSeries.length ? priced.filter(product => selectedSeries.includes(product.series || "")) : priced;
}

const spineColorOf = (product: ProductSummary) => SPINE_COLORS[Number(product.id.replace(/\D/g, "") || "0") % SPINE_COLORS.length];

interface Props {
  category?: Category;
  initialQuery?: string;
  initialLanguage?: string;
  initialAvailability?: string;
  initialPrice?: string;
  initialSeries?: string;
  initialSort?: string;
  initialPage?: number;
  shelfOnly?: boolean;
}

interface BookGeo { width: number; height: number; depth: number }

const iconProps = { width: 19, height: 19, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const SpinesIcon = () => <svg {...iconProps} aria-hidden="true"><path d="M5 4v16M10 4v16M14.5 4.5l4.2 15" /></svg>;
const CoversIcon = () => <svg {...iconProps} aria-hidden="true"><path d="M6 3h9a3 3 0 0 1 3 3v15H9a3 3 0 0 1-3-3V3z" /><path d="M6 18a3 3 0 0 1 3-3h9" /></svg>;
const GridIcon = () => <svg {...iconProps} aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="1" /><rect x="13" y="4" width="7" height="7" rx="1" /><rect x="4" y="13" width="7" height="7" rx="1" /><rect x="13" y="13" width="7" height="7" rx="1" /></svg>;
const ListIcon = () => <svg {...iconProps} aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11" /><rect x="4" y="4.5" width="3" height="3" rx="0.5" /><rect x="4" y="10.5" width="3" height="3" rx="0.5" /><rect x="4" y="16.5" width="3" height="3" rx="0.5" /></svg>;
const VIEW_META: { id: View; label: string; icon: ComponentType }[] = [
  { id: "spines", label: "Spines", icon: SpinesIcon },
  { id: "covers", label: "Covers", icon: CoversIcon },
  { id: "grid", label: "Grid", icon: GridIcon },
  { id: "list", label: "List", icon: ListIcon }
];

const BookSolid = React.memo(function BookSolid({ product, geo, spine, priority }: {
  product: ProductSummary; geo: BookGeo; spine: string; priority?: boolean;
}) {
  return <div
    className="rr-book-solid"
    style={{ "--book-w": `${geo.width}px`, "--book-h": `${geo.height}px`, "--depth": `${geo.depth}px`, "--spine": spine } as CSSProperties}
  >
    <div className="rr-book-face rr-book-front">
      <Image
        src={coverUrl(product)} alt="" fill sizes="180px" priority={priority} draggable={false}
        style={{ objectFit: "cover" }}
      />
    </div>
    <div className="rr-book-face rr-book-back" />
    <div className="rr-book-face rr-book-spine"><span className="rr-spine-line" /><span className="rr-spine-title">{product.title}</span><span className="rr-spine-publisher">m</span></div>
    <div className="rr-book-face rr-book-pages" />
    <div className="rr-book-face rr-book-top" />
  </div>;
});

export function ReadingRoom({ category, initialQuery = "", initialLanguage = "", initialAvailability = "", initialPrice = "", initialSeries = "", initialSort = "popular", initialPage = 1, shelfOnly = false }: Props) {
  const { products, currency, addToCart } = useStore();
  const router = useRouter();
  const [view, setView] = useState<View>(shelfOnly ? "spines" : "grid");
  const [query, setQuery] = useState(initialQuery);
  const [language, setLanguage] = useState(initialLanguage);
  const [availability, setAvailability] = useState(initialAvailability as Availability | "");
  const [price, setPrice] = useState(initialPrice);
  const [series, setSeries] = useState(initialSeries);
  const [sort, setSort] = useState(initialSort);
  const [page, setPage] = useState(initialPage);
  const [draft, setDraft] = useState<Facets>(EMPTY_FACETS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filterDialogRef = useRef<HTMLDialogElement>(null);
  const filterTriggerRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchId = useId();
  const dialogTitleId = useId();
  const shelvesRef = useRef<HTMLDivElement>(null);
  const layoutRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);

  useEffect(() => {
    if (shelfOnly) return;
    try {
      const saved = localStorage.getItem("magentapress-view");
      if (VIEWS.includes(saved as View)) setView(saved as View);
    } catch { /* storage may be unavailable */ }
  }, [shelfOnly]);

  const base = useMemo(() => {
    if (!category) return products;
    if (category.slug === "books") return products.filter(product =>
      product.category === "books" || product.type === "physical_book" || product.type === "ebook");
    return products.filter(product => product.category === category.slug || product.category === category.id);
  }, [category, products]);
  const languages = useMemo(() => [...new Set(base.map(product => product.language).filter(Boolean))].sort(), [base]);
  const seriesOptions = useMemo(() => [...new Set(base.map(product => product.series).filter(Boolean))].sort(), [base]);
  const facets = useMemo<Facets>(() => ({ language, availability, price, series }), [language, availability, price, series]);
  const activeKeys = FACET_KEYS.filter(key => Boolean(facets[key]));
  const showSeries = seriesOptions.length > 1 || Boolean(series) || Boolean(draft.series);
  const options: Record<FacetKey, FilterOption[]> = {
    language: [{ value: "", label: "All languages" }, ...languages.map(item => ({ value: item, label: item }))],
    price: (currency === "USD" ? USD_RANGES : PRICE_RANGES).map(range => ({ value: range.id, label: range.label })),
    availability: AVAILABILITY_OPTIONS,
    series: [{ value: "", label: "All series" }, ...seriesOptions.flatMap(item => item ? [{ value: item, label: item }] : [])]
  };
  const visibleFacetKeys = FACET_KEYS.filter(key => key !== "series" || showSeries);
  const filtered = useMemo(() => catalogueResults(base, query, facets, sort), [base, query, facets, sort]);
  const draftCount = useMemo(() => filtersOpen ? catalogueResults(base, query, draft, sort).length : filtered.length, [base, query, draft, sort, filtersOpen, filtered.length]);
  const hasResults = filtered.length > 0;

  // Keep the last filter reachable even while the catalogue heading is visible.
  useEffect(() => {
    const layout = layoutRef.current;
    if (shelfOnly || !layout) return;
    const desktop = window.matchMedia("(min-width: 901px)");
    const measure = () => {
      if (!desktop.matches) return;
      const top = Math.max(0, Math.ceil(layout.getBoundingClientRect().top));
      layout.style.setProperty("--catalogue-top", `${top}px`);
    };
    measure();
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [shelfOnly]);

  // Re-observe when the catalogue swaps between empty and populated states.
  useEffect(() => {
    const node = shelvesRef.current;
    if (!node) return;
    const update = () => setContainerWidth(node.clientWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasResults]);

  useEffect(() => () => {
    if (searchTimerRef.current !== null) clearTimeout(searchTimerRef.current);
  }, []);

  useEffect(() => {
    if (!filtersOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const media = window.matchMedia("(min-width: 901px)");
    const closeOnDesktop = () => { if (media.matches) filterDialogRef.current?.close(); };
    media.addEventListener("change", closeOnDesktop);
    return () => {
      document.body.style.overflow = previousOverflow;
      media.removeEventListener("change", closeOnDesktop);
    };
  }, [filtersOpen]);

  const totalPages = view === "spines" ? 1 : Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visible = shelfOnly ? filtered.slice(0, 24) : view === "spines" ? filtered
    : filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const mobile = containerWidth > 0 && containerWidth < 650;
  const columns = useMemo(() => {
    const width = containerWidth || 1280;
    if (view === "spines") return width < 470 ? 4 : width < 850 ? 8 : width < 1160 ? 10 : 12;
    if (view === "covers") return width < 470 ? 3 : width < 850 ? 6 : width < 1160 ? 9 : 12;
    return 1;
  }, [view, containerWidth]);
  const rows = useMemo(() => {
    const chunked: ProductSummary[][] = [];
    for (let start = 0; start < visible.length; start += columns) chunked.push(visible.slice(start, start + columns));
    return chunked;
  }, [visible, columns]);

  const geometryFor = (product: ProductSummary): BookGeo => {
    const aspect = DEFAULT_ASPECT;
    const width0 = containerWidth || 1280;
    if (view === "spines") {
      const slotWidth = (width0 - 28 - (columns - 1) * 2) / columns;
      const height = (mobile ? 173 : 191) + (Number(product.id.replace(/\D/g, "") || "0") % 5) * 4;
      return { width: height * aspect, height, depth: Math.max(24, Math.min(46, slotWidth - 10)) };
    }
    if (view === "covers") {
      const slotWidth = (width0 - 24 - (columns - 1) * 14) / columns;
      const height = Math.min(mobile ? 153 : 192, Math.max(50, slotWidth - 12) / aspect);
      return { width: height * aspect, height, depth: Math.max(10, height * aspect * 0.11) };
    }
    const height = view === "list" ? (mobile ? 95 : 118) : (mobile ? 145 : 190);
    return { width: height * aspect, height, depth: Math.max(10, height * aspect * 0.11) };
  };

  const syncUrl = (next: FilterChange) => {
    if (shelfOnly) return;
    window.scrollTo({ top: 0, behavior: "instant" });
    const params = new URLSearchParams();
    const merged = { q: query.trim(), language, availability, price, series, sort, ...next };
    if (merged.q) params.set("q", merged.q);
    if (merged.language) params.set("language", merged.language);
    if (merged.availability) params.set("availability", merged.availability);
    if (merged.price) params.set("price", merged.price);
    if (merged.series) params.set("series", merged.series);
    if (merged.sort && merged.sort !== "popular") params.set("sort", merged.sort);
    const suffix = params.toString();
    const url = `${window.location.pathname}${suffix ? `?${suffix}` : ""}`;
    if (url !== window.location.pathname + window.location.search) router.replace(url, { scroll: false });
  };
  const cancelSearchSync = () => {
    if (searchTimerRef.current !== null) clearTimeout(searchTimerRef.current);
    searchTimerRef.current = null;
  };
  const changeQuery = (value: string) => {
    setQuery(value);
    setPage(1);
    cancelSearchSync();
    searchTimerRef.current = setTimeout(() => {
      searchTimerRef.current = null;
      syncUrl({ q: value.trim() });
    }, 350);
  };
  const clearSearch = () => {
    cancelSearchSync();
    setQuery(""); setPage(1);
    syncUrl({ q: "" });
    searchRef.current?.focus();
  };
  const changeFilter = (key: FacetKey | "sort", value: string) => {
    cancelSearchSync();
    if (key === "language") setLanguage(value);
    if (key === "availability") setAvailability(value as Availability | "");
    if (key === "price") setPrice(value);
    if (key === "series") setSeries(value);
    if (key === "sort") setSort(value);
    setPage(1);
    syncUrl({ [key]: value });
  };
  const toggleFacet = (key: FacetKey, value: string, current: string) => {
    const selected = current ? current.split(",") : [];
    const next = selected.includes(value) ? selected.filter(item => item !== value) : [...selected, value];
    const nextValue = next.join(",");
    cancelSearchSync();
    if (key === "language") setLanguage(nextValue);
    if (key === "price") setPrice(nextValue);
    if (key === "availability") setAvailability(nextValue as Availability | "");
    if (key === "series") setSeries(nextValue);
    setPage(1); syncUrl({ [key]: nextValue });
  };
  const updateFacets = (next: Facets) => {
    cancelSearchSync();
    setLanguage(next.language);
    setAvailability(next.availability as Availability | "");
    setPrice(next.price);
    setSeries(next.series);
    setPage(1);
    syncUrl(next);
  };
  const clearFacets = () => updateFacets(EMPTY_FACETS);
  const reset = () => {
    cancelSearchSync();
    setQuery(""); setLanguage(""); setAvailability(""); setPrice(""); setSeries("");
    setSort("popular"); setPage(1);
    syncUrl({ q: "", ...EMPTY_FACETS, sort: "popular" });
  };
  const openFilters = () => {
    setDraft({ ...facets });
    filterDialogRef.current?.showModal();
    setFiltersOpen(true);
  };
  const closeFilters = () => filterDialogRef.current?.close();
  const handleFiltersClosed = () => {
    setFiltersOpen(false);
    filterTriggerRef.current?.focus({ preventScroll: true });
  };
  const applyFilters = () => { updateFacets(draft); closeFilters(); };
  const changeView = (next: View) => {
    if (shelfOnly) return;
    setView(next);
    try { localStorage.setItem("magentapress-view", next); } catch { /* storage may be unavailable */ }
  };

  const heading = category?.name || "The reading room";

  return <div className={`reading-room ${shelfOnly ? "rr-home-shelf" : ""}`}>
    {!shelfOnly && <style>{CATALOGUE_CSS}</style>}
    {shelfOnly ? <div className="mb-1 flex flex-wrap items-end justify-between gap-2"><div><p className="rr-eyebrow">MagentaPress — The reading room</p><h2 className="rr-title">New on the shelf<span>.</span></h2></div><span className="rr-control-label">Latest first</span></div> : <div className="rr-introduction rr-catalogue-heading">
      <div className="rr-catalogue-heading-copy">
        <div className="rr-catalogue-title-row">
          <div className="press"><p className="eyebrow">The collection</p><h1>{category?.slug === "books" ? "All books" : heading}</h1></div>
          <button ref={filterTriggerRef} type="button" className="rr-catalogue-filter-icon" onClick={openFilters} aria-label="Open filters" aria-haspopup="dialog" aria-expanded={filtersOpen}>
            <SlidersHorizontal size={19} strokeWidth={1.8} aria-hidden="true" />
            {activeKeys.length > 0 && <span className="rr-catalogue-filter-count" aria-label={`${activeKeys.length} active`}>{activeKeys.length}</span>}
          </button>
        </div>
      </div>
      <div className="rr-catalogue-heading-search">
        <form className="rr-catalogue-search rr-reading-room-search" role="search" onSubmit={event => {
          event.preventDefault(); cancelSearchSync(); setPage(1); syncUrl({ q: query.trim() });
        }}>
          <Search size={18} strokeWidth={1.7} aria-hidden="true" />
          <input ref={searchRef} id={searchId} type="search" value={query}
            onChange={event => changeQuery(event.target.value)} placeholder="Title, author, language or ISBN"
            aria-label="Search books by title, author, language or ISBN" autoComplete="off" />
          {query && <button className="rr-catalogue-search-clear" type="button" onClick={clearSearch} aria-label="Clear search"><X size={18} aria-hidden="true" /></button>}
        </form>
      </div>
    </div>}
    <div ref={layoutRef} className={shelfOnly ? "rr-home-products" : "rr-catalogue-layout"}>
    {!shelfOnly && <section className="rr-catalogue" aria-label="Book catalogue controls">
      <div className="rr-catalogue-panel">
        <div className="rr-catalogue-fields">
          <div className="rr-catalogue-facets" role="group" aria-label="Filter books">
            {visibleFacetKeys.map(key => <CatalogueChecks key={key} label={FACET_LABELS[key]} value={facets[key]}
              options={options[key]} onToggle={value => toggleFacet(key, value, facets[key])} onClear={() => changeFilter(key, "")} />)}
          </div>
          <div className="rr-catalogue-mobile-actions">
            <CatalogueSelect label="Sort by" className="rr-catalogue-sort" value={sort} options={SORT_OPTIONS} onChange={value => changeFilter("sort", value)} />
          </div>
        </div>
        {activeKeys.length > 0 && <div className="rr-catalogue-active" aria-label="Active filters">
          <span className="rr-catalogue-active-label">Active filters</span>
          {activeKeys.map(key => {
            const label = facets[key].split(",").map(value => options[key].find(option => option.value === value)?.label || value).join(", ");
            return <button className="rr-catalogue-chip" type="button" key={key}
              aria-label={`Remove ${FACET_LABELS[key].toLowerCase()} filter: ${label}`}
              onClick={() => changeFilter(key, "")}>
              <span>{label}</span><X size={15} strokeWidth={1.8} aria-hidden="true" />
            </button>;
          })}
          <button type="button" className="rr-catalogue-reset" onClick={clearFacets}>Clear all</button>
        </div>}
      </div>

      <div className="rr-catalogue-results">
        <p className="rr-catalogue-count" role="status" aria-live="polite" aria-atomic="true">
          <strong>{filtered.length} {filtered.length === 1 ? "edition" : "editions"}</strong>{query || activeKeys.length ? " found" : ""}
        </p>
        <div className="rr-catalogue-result-actions">
          <CatalogueSelect label="Sort by" className="rr-catalogue-sort rr-catalogue-desktop-sort"
            value={sort} options={SORT_OPTIONS} onChange={value => changeFilter("sort", value)} />
          <div className="rr-catalogue-view-group" role="group" aria-label="Catalogue layout">
            {VIEW_META.map(item => <button className="rr-catalogue-view" key={item.id} type="button"
              aria-pressed={view === item.id} onClick={() => changeView(item.id)} title={`${item.label} view`}>
              <item.icon /><span>{item.label}</span>
            </button>)}
          </div>
        </div>
      </div>

      <dialog ref={filterDialogRef} className="rr-catalogue-dialog" aria-labelledby={dialogTitleId}
        onClose={handleFiltersClosed} onClick={event => { if (event.target === event.currentTarget) closeFilters(); }}>
        <div className="rr-catalogue-dialog-head">
          <h2 id={dialogTitleId}>Filter books</h2>
          <button type="button" className="rr-catalogue-dialog-close" aria-label="Close filters" onClick={closeFilters}><X size={22} aria-hidden="true" /></button>
        </div>
        <div className="rr-catalogue-dialog-body">
          {visibleFacetKeys.map(key => <CatalogueChecks key={key} label={FACET_LABELS[key]} value={draft[key]} options={options[key]}
            onToggle={value => setDraft(previous => {
              const selected = previous[key] ? previous[key].split(",") : [];
              const next = selected.includes(value) ? selected.filter(item => item !== value) : [...selected, value];
              return { ...previous, [key]: next.join(",") };
            })} onClear={() => setDraft(previous => ({ ...previous, [key]: "" }))} />)}
        </div>
        <div className="rr-catalogue-dialog-footer">
          <button type="button" className="rr-catalogue-reset" onClick={() => setDraft({ ...EMPTY_FACETS })}>Reset filters</button>
          <button type="button" className="rr-catalogue-primary" onClick={applyFilters}>
            <span aria-live="polite">Show {draftCount} {draftCount === 1 ? "edition" : "editions"}</span>
          </button>
        </div>
      </dialog>
    </section>}

    {visible.length > 0 && <div className="rr-shelves" data-view={view} ref={shelvesRef} style={{ "--columns": columns } as CSSProperties}>
      {(view === "spines" || view === "covers") && rows.map((row, rowIndex) => <div className="rr-shelf-row" key={`${safePage}-${rowIndex}`} role="group" aria-label={`Shelf ${rowIndex + 1}`}>
        <span className="rr-shelf-number" aria-hidden="true">{String(rowIndex + 1).padStart(2, "0")}</span>
        {row.map((product, index) => {
          const geo = geometryFor(product);
          return <div className="rr-book-slot" key={product.id}>
            <Link className="rr-slot-trigger" href={`/${product.slug}`} aria-label={`View ${product.title}`}>
              <span className="rr-mini-position" style={{ "--book-w": `${geo.width}px`, "--book-h": `${geo.height}px` } as CSSProperties}>
                <BookSolid product={product} geo={geo} spine={spineColorOf(product)} priority={safePage === 1 && rowIndex === 0 && index < 6} />
              </span>
            </Link>
            <span className="rr-hover-card" aria-hidden="true">
              <span className="rr-hover-title">{product.title}</span>
              {product.author && <span className="rr-hover-author">{product.author}</span>}
              <span className="rr-price-stack"><span className="rr-hover-price">{formatProductPrice(product)}</span>{product.mrp != null && product.mrp * 100 > product.priceMinor && <del className="rr-old-price">{formatMoney(Math.round(product.mrp * 100), product.currency)}</del>}</span>
            </span>
            {product.availability !== "available" && <span className="rr-slot-badge">Unavailable</span>}
          </div>;
        })}
      </div>)}
      {view === "grid" && <div className="catalogue-books">
        {visible.map((product, index) => <ProductCard key={product.id} product={product} priority={safePage === 1 && index < 4} />)}
      </div>}
      {view === "list" && <div className="rr-card-list">
        {visible.map((product, index) => {
          const geo = geometryFor(product);
          return <article className="rr-product-card rr-list-card" key={product.id}>
            <Link className="rr-card-stage rr-slot-trigger" href={`/${product.slug}`} aria-label={`View ${product.title}`} title={product.title}>
              <span className="rr-mini-position" style={{ "--book-w": `${geo.width}px`, "--book-h": `${geo.height}px` } as CSSProperties}>
                <BookSolid product={product} geo={geo} spine={spineColorOf(product)} priority={safePage === 1 && index < 6} />
              </span>
            </Link>
            <div className="rr-card-info">
              <h3>{product.title}</h3>
              <p className="rr-card-meta">{product.language} · {product.author}</p>
              <p className="rr-card-description">{product.shortDescription || "Publisher description not yet available."}</p>
              <div className="rr-card-footer">
                <span className="rr-price-stack"><span className="rr-price">{formatProductPrice(product)}</span>{product.mrp != null && product.mrp * 100 > product.priceMinor && <del className="rr-old-price">{formatMoney(Math.round(product.mrp * 100), product.currency)}</del>}</span>
                <Link className="rr-text-button" href={`/${product.slug}`}>Read more ↗</Link>
                <button type="button" className="rr-quick-add" onClick={() => addToCart(product)} disabled={product.availability !== "available"}>
                  <ShoppingBag size={14} aria-hidden="true" />{product.availability === "available" ? "Add to bag" : "Unavailable"}
                </button>
              </div>
            </div>
          </article>;
        })}
      </div>}
    </div>}
    {visible.length === 0 && <div className={shelfOnly ? "rr-empty" : "rr-catalogue-empty"} ref={shelvesRef}>
      <span className="rr-catalogue-empty-icon"><Search size={25} strokeWidth={1.6} aria-hidden="true" /></span>
      <h2>{shelfOnly || !base.length ? "Nothing on this shelf." : "No matching editions"}</h2>
      <p>{shelfOnly || !base.length ? "There are currently no editions on this shelf." : "Try a different search or remove a filter to explore more books."}</p>
      {!shelfOnly && (query || activeKeys.length > 0 || sort !== "popular") && <button type="button" className="rr-catalogue-primary" onClick={reset}>Reset search & filters</button>}
    </div>}
    </div>

    {shelfOnly && <div className="mt-1 flex justify-end pt-1"><Link href="/shop/books" className="button button-secondary">View all books <ArrowRight size={16} /></Link></div>}
    {!shelfOnly && totalPages > 1 && <nav className="rr-pagination" aria-label="Catalogue pages">
      <button className="icon-button" disabled={safePage === 1} onClick={() => { setPage(safePage - 1); window.scrollTo({ top: 0, behavior: "smooth" }); }} aria-label="Previous page"><ArrowLeft size={17} /></button>
      <div className="rr-pagination-pages">
        {Array.from({ length: totalPages }, (_, index) => index + 1).map(number => <button
          key={number} className={number === safePage ? "is-current" : ""} aria-current={number === safePage ? "page" : undefined}
          onClick={() => { setPage(number); window.scrollTo({ top: 0, behavior: "smooth" }); }}
        >{number}</button>)}
      </div>
      <button className="icon-button" disabled={safePage === totalPages} onClick={() => { setPage(safePage + 1); window.scrollTo({ top: 0, behavior: "smooth" }); }} aria-label="Next page"><ArrowRight size={17} /></button>
    </nav>}
  </div>;
}

// Scoped styles are embedded to make this a drop-in replacement.
const CATALOGUE_CSS = `
/* The surrounding Reading Room keeps its existing typography, shelves and product styles. */
.rr-catalogue-heading { display: flex; flex-direction: row; align-items: start; justify-content: space-between; gap: 20px; margin: 0 0 8px; padding-bottom: 8px; border-bottom: 1px solid var(--rc-line); }
.rr-catalogue-heading-copy { min-width: 0; flex: 1 1 auto; }
.rr-catalogue-heading-copy .rr-title { margin-bottom: 2px; }
.rr-catalogue-heading-copy .rr-intro-copy { margin-top: 0; margin-bottom: 2px; }
.rr-catalogue-title-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.rr-catalogue-filter-icon { display: none; position: relative; place-items: center; width: 38px; height: 38px; flex: 0 0 38px; padding: 0; border: 1px solid var(--rc-line); border-radius: 9px; background: var(--rc-surface); color: var(--rc-accent); }
.rr-catalogue-filter-icon .rr-catalogue-filter-count { position: absolute; top: -6px; right: -6px; min-width: 18px; height: 18px; font-size: 10px; }
.rr-catalogue-heading-search { flex: 0 1 340px; width: min(40%, 340px); margin: 6px 0 0; }
.rr-catalogue-heading-search .rr-catalogue-search { min-height: 44px; border-bottom: 2px solid var(--rc-accent); border-bottom-left-radius: 0; border-bottom-right-radius: 0; }
.rr-catalogue-heading-search .rr-catalogue-search input { min-height: 42px; }
.rr-catalogue-heading-search .rr-catalogue-search input::placeholder { white-space: nowrap; }
.rr-catalogue-heading + .rr-catalogue { margin-top: 0; }
.rr-catalogue-layout { display: grid; grid-template-columns: minmax(190px, 224px) minmax(0, 1fr); grid-template-rows: auto 1fr; column-gap: 32px; align-items: start; }
.rr-catalogue-layout > .rr-catalogue { display: contents; }
@media (min-width: 901px) {
  .rr-catalogue-panel {
    --sticky-top: calc(var(--header-height) + 12px);
    position: sticky;
    top: var(--sticky-top);
    max-height: calc(100dvh - max(var(--sticky-top), var(--catalogue-top, 0px)) - 16px);
    overflow-y: auto;
    overscroll-behavior-y: contain;
    scrollbar-width: thin;
  }
}
.rr-catalogue-layout > .rr-catalogue > .rr-catalogue-panel { grid-column: 1; grid-row: 1 / span 2; padding: 16px; background: transparent; border: 0; border-right: 1px solid var(--rc-line); border-radius: 0; }
.rr-catalogue-layout .rr-catalogue-fields { display: block; }
.rr-catalogue-layout .rr-catalogue-facets { display: grid; grid-template-columns: 1fr; gap: 18px; }
.rr-catalogue-layout .rr-catalogue-results { grid-column: 2; grid-row: 1; padding: 0 0 10px; margin-bottom: 0; }
.rr-catalogue-layout > .rr-shelves, .rr-catalogue-layout > .rr-catalogue-empty { grid-column: 2; grid-row: 2; }
.rr-catalogue-layout > .rr-shelves { margin-top: 0; padding-top: 0; }
.rr-catalogue-layout > .rr-shelves .rr-shelf-row:first-child { margin-top: 0; padding-top: 0; }
.rr-catalogue-layout .rr-catalogue-active { align-items: flex-start; flex-direction: column; border-top: 1px solid var(--rc-line); }
.rr-catalogue-layout .rr-catalogue-active-label { display: block; }
.rr-catalogue-check-group { min-width: 0; margin: 0; padding: 0; border: 0; }
.rr-catalogue-check-heading { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 9px; }
.rr-catalogue-check-heading legend { color: var(--rc-ink); font-size: 14px; font-weight: 650; }
.rr-catalogue-check-heading button { padding: 2px 0; border: 0; background: transparent; color: var(--rc-accent); font-size: 12px; font-weight: 600; }
.rr-catalogue-check-options { display: grid; gap: 8px; }
.rr-catalogue-check { display: flex; align-items: center; gap: 9px; min-height: 28px; margin: 0; color: var(--rc-muted); font-size: 13px; cursor: pointer; }
.rr-catalogue-check input { appearance: none; width: 17px; height: 17px; flex: 0 0 17px; margin: 0; border: 1px solid #aaa096; border-radius: 4px; background: var(--rc-field); display: grid; place-content: center; cursor: pointer; }
.rr-catalogue-check input::before { content: ""; width: 8px; height: 5px; border: solid white; border-width: 0 0 2px 2px; transform: rotate(-45deg) scale(0); transition: transform .12s ease; }
.rr-catalogue-check input:checked { border-color: var(--rc-accent); background: var(--rc-accent); }
.rr-catalogue-check input:checked::before { transform: rotate(-45deg) scale(1); }
.rr-catalogue-check input:focus-visible { outline: 2px solid var(--rc-focus); outline-offset: 2px; }
.rr-catalogue-check:has(input:checked) { color: var(--rc-ink); font-weight: 600; }
@media (max-width: 900px) { .rr-catalogue-heading { gap: 14px; margin-bottom: 5px; padding-bottom: 5px; } .rr-catalogue-heading-search { flex-basis: 290px; width: min(42%, 290px); margin-top: 2px; } }
@media (max-width: 600px) { .rr-catalogue-heading { align-items: stretch; flex-direction: column; gap: 3px; margin-bottom: 4px; padding-bottom: 5px; } .rr-catalogue-heading-search { flex: none; width: 100%; margin: 0; } }

.rr-catalogue, .rr-catalogue-dialog, .rr-catalogue-empty {
  --rc-ink: #29251f;
  --rc-muted: #665e55;
  --rc-accent: #701B3F;
  --rc-accent-hover: #701B3F;
  --rc-surface: #fcfaf5;
  --rc-field: #fffdf9;
  --rc-border: #998e81;
  --rc-line: #e1dbd1;
  --rc-tint: #f5e8ee;
  --rc-radius: 8px;
  --rc-panel-radius: 14px;
  --rc-focus: #8d2450;
  font-family: var(--font-sans), system-ui, sans-serif;
  color: var(--rc-ink);
}
.rr-catalogue *, .rr-catalogue-dialog *, .rr-catalogue-empty * { box-sizing: border-box; }
:where(.rr-catalogue button, .rr-catalogue select, .rr-catalogue input,
.rr-catalogue-dialog button, .rr-catalogue-dialog select, .rr-catalogue-empty button) {
  font: inherit;
  color: inherit;
  letter-spacing: normal;
  text-transform: none;
}
.rr-catalogue button, .rr-catalogue-dialog button, .rr-catalogue-empty button { cursor: pointer; }
.rr-catalogue button:focus-visible, .rr-catalogue select:focus-visible, .rr-catalogue input:focus-visible,
.rr-catalogue-dialog button:focus-visible, .rr-catalogue-dialog select:focus-visible,
.rr-catalogue-empty button:focus-visible {
  outline: 2px solid var(--rc-focus); outline-offset: 3px;
}
.rr-catalogue { margin: 0 0 28px; min-width: 0; }
.rr-catalogue-panel {
  padding: 22px 24px;
  background: var(--rc-surface);
  border: 1px solid var(--rc-line);
  border-radius: var(--rc-panel-radius);
}
.rr-catalogue-fields { display: flex; gap: 16px; align-items: end; }
.rr-catalogue-search-field { flex: 1.75 1 300px; min-width: 0; margin: 0; }
.rr-catalogue-facets { display: flex; gap: 12px; flex: 3.1 1 600px; min-width: 0; }
.rr-catalogue-facets > * { flex: 1 1 0; min-width: 0; }
.rr-catalogue-label {
  display: block; font-size: 12px; font-weight: 600; line-height: 1.4;
  color: var(--rc-muted); margin: 0 0 8px; letter-spacing: .015em;
}
.rr-catalogue-search {
  display: flex; align-items: center; gap: 10px; min-width: 0;
  min-height: 50px; background: var(--rc-field);
  border: 1px solid var(--rc-border); border-radius: var(--rc-radius);
  padding: 0 11px 0 14px;
}
.rr-catalogue-search:focus-within { border-color: var(--rc-focus); box-shadow: 0 0 0 2px var(--rc-tint); }
.rr-catalogue-search > svg { flex-shrink: 0; color: var(--rc-accent); }
.rr-catalogue-search input {
  flex: 1; width: 100%; min-width: 0; border: 0; padding: 0;
  font-size: 14px; line-height: 1.4; min-height: 48px; outline: none;
  box-shadow: none; background: transparent;
}
.rr-catalogue-search input:focus-visible { outline: none; }
.rr-catalogue-search input::placeholder { color: var(--rc-muted); opacity: 1; }
.rr-catalogue-search input::-webkit-search-cancel-button { display: none; }
.rr-catalogue-search-clear, .rr-catalogue-dialog-close {
  display: grid; place-items: center; flex: 0 0 44px; width: 44px; height: 44px;
  padding: 0; border: 0; border-radius: var(--rc-radius); background: transparent;
  color: var(--rc-muted); margin: 0 -7px 0 0;
}
.rr-catalogue-search-clear:hover, .rr-catalogue-dialog-close:hover { background: var(--rc-tint); color: var(--rc-accent); }
.rr-catalogue-field { display: block; min-width: 0; margin: 0; }
.rr-catalogue-select-wrap { position: relative; display: block; min-width: 0; }
.rr-catalogue-select {
  appearance: none; -webkit-appearance: none; width: 100%; min-width: 0;
  min-height: 50px; border: 1px solid var(--rc-border); border-radius: var(--rc-radius);
  background: var(--rc-field); padding: 0 34px 0 13px; font-size: 14px; line-height: 1.4;
  cursor: pointer; text-overflow: ellipsis;
}
.rr-catalogue-select-wrap > svg {
  position: absolute; right: 12px; top: 50%; transform: translateY(-50%);
  pointer-events: none; color: var(--rc-muted);
}
.rr-catalogue-select:hover, .rr-catalogue-search:hover { border-color: #93877a; }
.rr-catalogue-field.is-filtered .rr-catalogue-select {
  color: var(--rc-accent); border-color: var(--rc-accent); background: var(--rc-tint);
  font-weight: 600;
}
.rr-catalogue-field.is-filtered .rr-catalogue-select-wrap > svg { color: var(--rc-accent); }
.rr-catalogue-mobile-actions { display: none; }
.rr-catalogue-active {
  display: flex; align-items: center; flex-wrap: wrap; gap: 8px;
  margin: 18px 0 0; padding: 12px 0 0; border-top: 1px solid var(--rc-line);
}
.rr-catalogue-active-label { color: var(--rc-muted); font-size: 12px; font-weight: 600; margin-right: 4px; }
.rr-catalogue-chip {
  min-height: 44px; display: inline-flex; align-items: center; justify-content: center;
  gap: 8px; border: 1px solid #dec3d0; border-radius: 999px;
  padding: 6px 12px; background: var(--rc-tint); color: var(--rc-accent) !important;
  font-size: 13px !important; font-weight: 600 !important; text-align: left;
  white-space: normal; overflow-wrap: anywhere; max-width: 100%;
}
.rr-catalogue-chip svg { flex-shrink: 0; }
.rr-catalogue-chip:hover { border-color: var(--rc-accent); }
.rr-catalogue-reset {
  min-height: 44px; padding: 0 8px; border: 0; border-radius: var(--rc-radius);
  color: var(--rc-accent) !important; background: transparent;
  font-size: 13px !important; font-weight: 600 !important; text-decoration: underline;
  text-underline-offset: 4px; white-space: nowrap;
}
.rr-catalogue-reset:hover { background: var(--rc-tint); }
.rr-catalogue-results {
  display: flex; align-items: center; justify-content: space-between;
  gap: 18px; padding: 16px 0; border-bottom: 1px solid var(--rc-line);
}
.rr-catalogue-count { flex-shrink: 0; color: var(--rc-muted); font-size: 14px; line-height: 1.4; margin: 0; }
.rr-catalogue-count strong { color: var(--rc-ink); font-weight: 600; }
.rr-catalogue-result-actions { display: flex; align-items: center; justify-content: flex-end; gap: 28px; min-width: 0; }
.rr-catalogue-sort { display: flex; align-items: center; gap: 8px; }
.rr-catalogue-sort .rr-catalogue-label { margin: 0; flex-shrink: 0; }
.rr-catalogue-sort .rr-catalogue-select { min-height: 46px; width: 172px; }
.rr-catalogue-view-group {
  display: flex; align-items: center; gap: 3px; padding: 3px;
  background: #ebe7df; border: 1px solid var(--rc-line); border-radius: 10px;
}
.rr-catalogue-view {
  display: inline-flex; align-items: center; justify-content: center; gap: 7px;
  padding: 0 12px; min-height: 44px; flex: 1 1 auto; min-width: 0;
  color: var(--rc-muted) !important; background: transparent;
  border: 1px solid transparent; border-radius: 7px; white-space: nowrap;
  font-size: 13px !important; font-weight: 500 !important;
}
.rr-catalogue-view > svg { width: 17px; height: 17px; flex-shrink: 0; }
.rr-catalogue-view[aria-pressed="true"] {
  color: var(--rc-accent) !important; background: var(--rc-field);
  border-color: #dec3d0; font-weight: 600 !important;
  box-shadow: 0 1px 2px rgb(41 37 31 / .07);
}
.rr-catalogue-view:not([aria-pressed="true"]):hover { background: #f5f1e9; color: var(--rc-ink) !important; }
.rr-catalogue-filter-trigger, .rr-catalogue-primary {
  display: inline-flex; align-items: center; justify-content: center; gap: 9px;
  min-height: 50px; border-radius: var(--rc-radius); padding: 0 14px;
  border: 1px solid var(--rc-accent); font-size: 14px !important; font-weight: 600 !important;
  background: var(--rc-accent); color: #fff !important;
}
.rr-catalogue-filter-trigger:hover, .rr-catalogue-primary:hover { background: var(--rc-accent-hover); border-color: var(--rc-accent-hover); }
.rr-catalogue-filter-count {
  display: grid; place-items: center; min-width: 22px; height: 22px; padding: 0 5px;
  border-radius: 999px; background: #fff; color: var(--rc-accent);
  font-size: 12px; font-weight: 700;
}
.rr-catalogue-dialog:not([open]) { display: none; }
.rr-catalogue-dialog {
  position: fixed; inset: auto 0 0; margin: 0 auto;
  width: min(100%, 560px); max-width: none; max-height: 85vh; max-height: 85dvh;
  border: 1px solid var(--rc-line); border-bottom: none; border-radius: 20px 20px 0 0;
  background: var(--rc-surface); padding: 0;
  box-shadow: 0 -12px 40px rgb(41 37 31 / .16); overflow: hidden;
}
.rr-catalogue-dialog[open] { display: flex; flex-direction: column; }
.rr-catalogue-dialog::backdrop { background: rgb(37 29 23 / .44); }
.rr-catalogue-dialog-head {
  flex: 0 0 auto; display: flex; align-items: center; justify-content: space-between;
  gap: 12px; padding: 18px 20px; border-bottom: 1px solid var(--rc-line);
}
.rr-catalogue-dialog-head h2 { font-family: var(--font-editorial), Georgia, serif; font-size: var(--type-book-title); font-weight: 400; line-height: 1.15; margin: 0; }
.rr-catalogue-dialog-head p { color: var(--rc-muted); font-size: 13px; margin: 6px 0 0; line-height: 1.4; }
.rr-catalogue-dialog-close { margin: 0; }
.rr-catalogue-dialog-body { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 22px 20px; display: grid; gap: 18px; }
.rr-catalogue-dialog-body .rr-catalogue-check-heading legend { font-size: 15px; }
.rr-catalogue-dialog-body .rr-catalogue-check { min-height: 36px; font-size: 15px; }
.rr-catalogue-dialog-footer {
  flex: 0 0 auto; display: grid; grid-template-columns: auto minmax(0,1fr);
  gap: 16px; align-items: center; padding: 15px 20px max(15px, env(safe-area-inset-bottom));
  border-top: 1px solid var(--rc-line); background: var(--rc-surface);
}
.rr-catalogue-dialog-footer .rr-catalogue-primary { width: 100%; min-height: 52px; }
.rr-catalogue-empty {
  min-height: 290px; padding: 44px 20px; text-align: center;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px;
  border: 1px dashed var(--rc-border); border-radius: var(--rc-panel-radius); background: #faf7f0;
}
.rr-catalogue-empty-icon {
  width: 56px; height: 56px; display: grid; place-items: center;
  border: 1px solid #dec3d0; border-radius: 50%; background: var(--rc-tint); color: var(--rc-accent); margin-bottom: 4px;
}
.rr-catalogue-empty h2 { font-family: var(--font-editorial), Georgia, serif; font-weight: 400; font-size: var(--type-book-title); line-height: var(--leading-book); margin: 0; }
.rr-catalogue-empty p { color: var(--rc-muted); max-width: 420px; font-size: var(--type-body); line-height: 1.6; margin: 0 0 4px; }
@media (max-width: 1199px) {
  .rr-catalogue-panel { padding: 16px 18px; }
  .rr-catalogue-fields { flex-wrap: wrap; gap: 10px 14px; }
  .rr-catalogue-search-field { flex: 1 1 100%; }
  .rr-catalogue-facets { flex: 1 1 100%; gap: 10px; }
  .rr-catalogue-label { margin-bottom: 5px; }
  .rr-catalogue-search, .rr-catalogue-select { min-height: 44px; }
  .rr-catalogue-search input { min-height: 42px; }
}
@media (max-width: 900px) {
  .rr-catalogue-filter-icon { display: grid; }
  .rr-catalogue-layout { display: block; }
  .rr-catalogue-layout > .rr-catalogue > .rr-catalogue-panel { display: block; margin: 0; padding: 0; background: transparent; border: 0; border-radius: 0; }
  .rr-catalogue-layout .rr-catalogue-active { margin: 0 0 4px; padding: 0; border: 0; }
  .rr-catalogue-layout .rr-catalogue-fields { display: grid; }
  .rr-catalogue-layout .rr-catalogue-facets { display: none; }
  .rr-catalogue-layout .rr-catalogue-active { align-items: center; flex-direction: row; }
  .rr-catalogue-layout .rr-catalogue-active-label { display: none; }
  .rr-catalogue-layout .rr-catalogue-results { padding: 0 0 10px; margin-bottom: 0; }
  .rr-catalogue-layout > .rr-shelves { margin-top: 0; padding-top: 0; }
  .rr-catalogue-panel { padding: 13px; border-radius: 12px; }
  .rr-catalogue-fields { display: grid; gap: 9px; }
  .rr-catalogue-facets, .rr-catalogue-desktop-sort { display: none; }
  .rr-catalogue-mobile-actions { display: none; }
  .rr-catalogue-desktop-sort { display: flex; gap: 0; min-width: 0; }
  .rr-catalogue-desktop-sort > .rr-catalogue-label { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; border: 0; }
  .rr-catalogue-desktop-sort .rr-catalogue-select { width: auto; min-width: 118px; max-width: 168px; min-height: 38px; padding: 0 28px 0 11px; border-color: var(--rc-line); border-radius: 8px; background: var(--rc-surface); font-size: 13px; text-overflow: ellipsis; }
  .rr-catalogue-desktop-sort .rr-catalogue-select-wrap > svg { right: 8px; width: 15px; height: 15px; }
  .rr-catalogue-search input { font-size: 16px; }
  .rr-catalogue-active { margin-top: 9px; padding-top: 8px; gap: 6px; }
  .rr-catalogue-active-label { display: none; }
  .rr-catalogue-results { flex-wrap: wrap; flex-direction: row; align-items: center; gap: 10px 12px; padding: 11px 0; }
  .rr-catalogue-result-actions { justify-content: flex-end; display: flex; align-items: center; gap: 10px; min-width: 0; }
  .rr-catalogue-view-group { width: auto; display: flex; min-width: 0; }
  .rr-catalogue-view { padding: 0 7px; gap: 5px; }
}
@media (max-width: 640px) {
  .rr-catalogue-results { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 10px 12px; }
  .rr-catalogue-result-actions { display: contents; }
  .rr-catalogue-count { grid-column: 1; grid-row: 1; font-size: 13px; min-width: 0; }
  .rr-catalogue-desktop-sort { grid-column: 2; grid-row: 1; justify-self: end; }
  .rr-catalogue-desktop-sort .rr-catalogue-select { min-width: 116px; max-width: 156px; min-height: 40px; }
  .rr-catalogue-view-group { grid-column: 1 / -1; grid-row: 2; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); width: 100%; }
  .rr-catalogue-view { min-width: 0; padding: 6px 4px; }
}
@media (max-width: 480px) {
  .reading-room:not(.rr-home-shelf) > .rr-introduction { display: block; margin-bottom: 16px; padding-bottom: 0; }
  .reading-room:not(.rr-home-shelf) > .rr-introduction .rr-title { font-size: var(--type-hero); }
  .reading-room:not(.rr-home-shelf) > .rr-introduction .rr-interaction-note { display: none; }
  .rr-catalogue { margin-bottom: 16px; }
  .rr-catalogue-panel { padding: 10px; }
  .rr-catalogue-search { padding-left: 10px; gap: 8px; }
  .rr-catalogue-view { flex-direction: column; gap: 3px; min-height: 48px; font-size: 11px !important; }
  .rr-catalogue-view > svg { width: 15px; height: 15px; }
  .rr-catalogue-count { font-size: 13px; }
  .rr-catalogue-empty { min-height: 250px; padding: 24px 16px; }
  .rr-catalogue-empty p { font-size: var(--type-body); }
}
@media (prefers-reduced-motion: no-preference) {
  .rr-catalogue button, .rr-catalogue select, .rr-catalogue-dialog button, .rr-catalogue-dialog select {
    transition: background-color .15s ease, border-color .15s ease, color .15s ease;
  }
}
.rr-reading-room-search { position: relative; border-bottom: 0 !important; padding-bottom: 3px; }
.rr-reading-room-search::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 3px; background: #8d2450; pointer-events: none; }
.rr-catalogue-result-actions .rr-catalogue-desktop-sort { margin-right: 0; }
.rr-catalogue-result-actions .rr-catalogue-view-group { margin-left: 0; }

`;

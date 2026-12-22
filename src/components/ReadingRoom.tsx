"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { ComponentType, CSSProperties, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Search, ShoppingBag } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { imageUrl } from "@/lib/image-url";
import { filterProducts, formatMoney, searchProducts } from "@/lib/commerce";
import type { Availability, Category, ProductSummary } from "@/types";

const SPINE_COLORS = ["#721b3c", "#263e37", "#9a583b", "#353149", "#7b3130", "#4a5a68", "#7b6136", "#442d3a"];
const VIEWS = ["spines", "covers", "grid", "list"] as const;
type View = (typeof VIEWS)[number];
const pageSize = 36;
const DEFAULT_ASPECT = 0.72;

const PRICE_RANGES = [
  { id: "under-250", label: "Under ₹250", min: 0, max: 25000 },
  { id: "250-500", label: "₹250 – ₹500", min: 25000, max: 50000 },
  { id: "500-1000", label: "₹500 – ₹1,000", min: 50000, max: 100000 },
  { id: "above-1000", label: "₹1,000 & above", min: 100000, max: Number.POSITIVE_INFINITY }
] as const;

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
        src={imageUrl(product.image)} alt="" fill sizes="180px" priority={priority} draggable={false}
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
  const { products, addToCart } = useStore();
  const router = useRouter();
  const [view, setView] = useState<View>("spines");
  const [query, setQuery] = useState(initialQuery);
  const [language, setLanguage] = useState(initialLanguage);
  const [availability, setAvailability] = useState(initialAvailability as Availability | "");
  const [price, setPrice] = useState(initialPrice);
  const [series, setSeries] = useState(initialSeries);
  const [sort, setSort] = useState(initialSort);
  const [page, setPage] = useState(initialPage);
  const shelvesRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);

  useEffect(() => {
    if (shelfOnly) return;
    try {
      const saved = localStorage.getItem("magentapress-view");
      if (VIEWS.includes(saved as View)) setView(saved as View);
    } catch { /* storage may be unavailable */ }
  }, [shelfOnly]);

  useEffect(() => {
    const node = shelvesRef.current;
    if (!node) return;
    const update = () => setContainerWidth(node.clientWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const languages = [...new Set(products.map(product => product.language))].sort();
  const base = useMemo(() => category ? products.filter(product => product.category === category.slug) : products, [category, products]);
  const seriesOptions = useMemo(() => [...new Set(base.map(product => product.series).filter(Boolean))].sort(), [base]);
  const filtered = useMemo(() => {
    const result = filterProducts(searchProducts(base, query), {
      language: language || undefined,
      availability: availability || undefined,
      sort: sort as "popular" | "newest" | "price-asc" | "price-desc"
    });
    const range = PRICE_RANGES.find(item => item.id === price);
    const priced = range ? result.filter(product => product.priceMinor >= range.min && product.priceMinor < range.max) : result;
    return series ? priced.filter(product => product.series === series) : priced;
  }, [base, query, language, availability, price, series, sort]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visible = shelfOnly ? filtered.slice(0, 24) : filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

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

  const syncUrl = (next: { q?: string; language?: string; availability?: string; price?: string; series?: string; sort?: string }) => {
    const params = new URLSearchParams();
    const merged = { q: query.trim(), language, availability, price, series, sort, ...next };
    if (merged.q) params.set("q", merged.q);
    if (merged.language) params.set("language", merged.language);
    if (merged.availability) params.set("availability", merged.availability);
    if (merged.price) params.set("price", merged.price);
    if (merged.series) params.set("series", merged.series);
    if (merged.sort && merged.sort !== "popular") params.set("sort", merged.sort);
    const suffix = params.toString();
    router.replace(`${window.location.pathname}${suffix ? `?${suffix}` : ""}`, { scroll: false });
  };
  const changeFilter = (key: "language" | "availability" | "price" | "series" | "sort", value: string) => {
    if (key === "language") setLanguage(value);
    if (key === "availability") setAvailability(value as Availability | "");
    if (key === "price") setPrice(value);
    if (key === "series") setSeries(value);
    if (key === "sort") setSort(value);
    setPage(1);
    syncUrl({ [key]: value });
  };
  const reset = () => { setQuery(""); setLanguage(""); setAvailability(""); setPrice(""); setSeries(""); setSort("popular"); setPage(1); router.replace(window.location.pathname); };
  const changeView = (next: View) => {
    if (shelfOnly) return;
    setView(next);
    try { localStorage.setItem("magentapress-view", next); } catch { /* storage may be unavailable */ }
  };

  const heading = category?.name || "The reading room";
  const description = category?.description;

  return <div className={`reading-room ${shelfOnly ? "rr-home-shelf" : ""}`}>
    {shelfOnly ? <div className="mb-3 flex flex-wrap items-end justify-between gap-3"><div><p className="rr-eyebrow">MagentaPress — The reading room</p><h2 className="rr-title">New on the shelf<span>.</span></h2></div><span className="rr-control-label">Latest first</span></div> : <div className="rr-introduction">
      <div>
        <p className="rr-eyebrow">Magenta Press — The reading room</p>
        <h1 className="rr-title">{heading}<span>.</span></h1>
        {description && <p className="rr-intro-copy">{description}</p>}
      </div>
      <p className="rr-interaction-note"><span>Hover to peek · Click a book to view details</span><br /><span className="rr-instruction-touch">Tap a book to view details</span></p>
    </div>}

    {!shelfOnly && <div className="rr-toolbar">
      <div className="rr-view-controls" role="group" aria-label="Shelf layout">
        <span className="rr-control-label">View</span>
        {VIEW_META.map(item => <button
          key={item.id} type="button" aria-pressed={view === item.id} onClick={() => changeView(item.id)} title={`${item.label} view`}
        ><item.icon /><span>{item.label}</span></button>)}
      </div>
      <form className="rr-search" onSubmit={event => { event.preventDefault(); setPage(1); syncUrl({ q: query.trim() }); }}>
        <Search size={17} aria-hidden="true" />
        <label className="sr-only" htmlFor="rr-search">Search this shelf</label>
        <input id="rr-search" value={query} onChange={event => { setQuery(event.target.value); setPage(1); }} placeholder="Title, author, language or ISBN…" />
      </form>
      <p className="rr-results-count" aria-live="polite">{filtered.length} {filtered.length === 1 ? "edition" : "editions"}</p>
    </div>}
    {!shelfOnly && <div className="rr-filters">
      <label><span className="rr-control-label">Language</span>
        <select value={language} onChange={event => changeFilter("language", event.target.value)}>
          <option value="">All languages</option>
          {languages.map(item => <option key={item}>{item}</option>)}
        </select>
      </label>
      <label><span className="rr-control-label">Price</span>
        <select value={price} onChange={event => changeFilter("price", event.target.value)}>
          <option value="">Any price</option>
          {PRICE_RANGES.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
        </select>
      </label>
      <label><span className="rr-control-label">Availability</span>
        <select value={availability} onChange={event => changeFilter("availability", event.target.value)}>
          <option value="">All titles</option>
          <option value="available">Available</option>
          <option value="unavailable">Out of stock</option>
          <option value="preorder">Pre-order</option>
        </select>
      </label>
      {seriesOptions.length > 1 && <label><span className="rr-control-label">Series</span>
        <select value={series} onChange={event => changeFilter("series", event.target.value)}>
          <option value="">All series</option>
          {seriesOptions.map(item => <option key={item}>{item}</option>)}
        </select>
      </label>}
      <label><span className="rr-control-label">Sort</span>
        <select value={sort} onChange={event => changeFilter("sort", event.target.value)}>
          <option value="popular">Popular</option>
          <option value="newest">Newest</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
        </select>
      </label>
      {(language || availability || price || series || query || sort !== "popular") && <button type="button" className="rr-text-button" onClick={reset}>Clear filters</button>}
    </div>}

    {visible.length > 0 ? <div className="rr-shelves" data-view={view} ref={shelvesRef} style={{ "--columns": columns } as CSSProperties}>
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
              <span className="rr-hover-price">{formatMoney(product.priceMinor, product.currency)}</span>
            </span>
            {product.availability !== "available" && <span className="rr-slot-badge">Unavailable</span>}
          </div>;
        })}
      </div>)}
      {view === "grid" && <div className="rr-card-grid">
        {visible.map((product, index) => {
          const geo = geometryFor(product);
          return <article className="rr-product-card" key={product.id}>
            <Link className="rr-card-stage rr-slot-trigger" href={`/${product.slug}`} aria-label={`View ${product.title}`} title={product.title}>
              <span className="rr-mini-position" style={{ "--book-w": `${geo.width}px`, "--book-h": `${geo.height}px` } as CSSProperties}>
                <BookSolid product={product} geo={geo} spine={spineColorOf(product)} priority={safePage === 1 && index < 5} />
              </span>
            </Link>
            <div className="rr-card-info">
              <h3>{product.title}</h3>
              <p className="rr-card-meta">{product.language} · {product.author}</p>
              <p className="rr-card-description">{product.shortDescription || "Publisher description not yet available."}</p>
              <div className="rr-card-footer">
                <span className="rr-price">{formatMoney(product.priceMinor, product.currency)}</span>
                <Link className="rr-text-button" href={`/${product.slug}`}>Read more ↗</Link>
                <button type="button" className="rr-quick-add" onClick={() => addToCart(product)} disabled={product.availability !== "available"}>
                  <ShoppingBag size={14} aria-hidden="true" />{product.availability === "available" ? "Add to bag" : "Unavailable"}
                </button>
              </div>
            </div>
          </article>;
        })}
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
                <span className="rr-price">{formatMoney(product.priceMinor, product.currency)}</span>
                <Link className="rr-text-button" href={`/${product.slug}`}>Read more ↗</Link>
                <button type="button" className="rr-quick-add" onClick={() => addToCart(product)} disabled={product.availability !== "available"}>
                  <ShoppingBag size={14} aria-hidden="true" />{product.availability === "available" ? "Add to bag" : "Unavailable"}
                </button>
              </div>
            </div>
          </article>;
        })}
      </div>}
    </div> : <div className="rr-empty" ref={shelvesRef}>
      <Search size={28} aria-hidden="true" />
      <h2>Nothing on this shelf.</h2>
      <p>No editions match these filters. Try another language or clear your search.</p>
      <button type="button" className="rr-text-button" onClick={reset}>Clear filters</button>
    </div>}

    {shelfOnly && <div className="mt-2 flex justify-end border-t border-[var(--rr-line)] pt-5"><Link href="/shop/books" className="button button-secondary">View all books <ArrowRight size={16} /></Link></div>}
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

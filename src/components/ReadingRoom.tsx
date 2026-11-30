"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { ComponentType, CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, BookOpen, Search, ShoppingBag, X } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { filterProducts, formatMoney, searchProducts } from "@/lib/commerce";
import type { Availability, Category, ProductSummary } from "@/types";

const BookDetailScene = dynamic(() => import("@/components/BookDetailScene"), { ssr: false });

const SPINE_COLORS = ["#721b3c", "#263e37", "#9a583b", "#353149", "#7b3130", "#4a5a68", "#7b6136", "#442d3a"];
const VIEWS = ["spines", "covers", "grid", "list"] as const;
type View = (typeof VIEWS)[number];
const pageSize = 36;
const DEFAULT_ASPECT = 0.72;
const FLIGHT_EASE = "cubic-bezier(.16,1,.3,1)";

const spineColorOf = (product: ProductSummary) => SPINE_COLORS[Number(product.id.replace(/\D/g, "") || "0") % SPINE_COLORS.length];

interface Props {
  category?: Category;
  initialQuery?: string;
  initialLanguage?: string;
  initialAvailability?: string;
  initialSort?: string;
  initialPage?: number;
}

interface BookGeo { width: number; height: number; depth: number }
interface Flight {
  product: ProductSummary;
  rect: { left: number; top: number; width: number; height: number };
  geo: BookGeo;
  spine: string;
  pose: "spine" | "cover";
}
type Phase = "opening" | "open" | "closing" | "added";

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
        src={product.image} alt="" fill sizes="180px" priority={priority} draggable={false}
        style={{ objectFit: "cover" }}
      />
    </div>
    <div className="rr-book-face rr-book-back" />
    <div className="rr-book-face rr-book-spine"><span className="rr-spine-line" /><span className="rr-spine-title">{product.title}</span><span className="rr-spine-publisher">m</span></div>
    <div className="rr-book-face rr-book-pages" />
    <div className="rr-book-face rr-book-top" />
  </div>;
});

export function ReadingRoom({ category, initialQuery = "", initialLanguage = "", initialAvailability = "", initialSort = "popular", initialPage = 1 }: Props) {
  const { products, addToCart } = useStore();
  const router = useRouter();
  const [view, setView] = useState<View>("spines");
  const [mounted, setMounted] = useState(false);
  const [query, setQuery] = useState(initialQuery);
  const [language, setLanguage] = useState(initialLanguage);
  const [availability, setAvailability] = useState(initialAvailability as Availability | "");
  const [sort, setSort] = useState(initialSort);
  const [page, setPage] = useState(initialPage);
  const [flight, setFlight] = useState<Flight | null>(null);
  const [phase, setPhase] = useState<Phase>("open");
  const [opened, setOpened] = useState(false);
  const [sceneState, setSceneState] = useState<"loading" | "ready" | "unavailable">("loading");
  const [reducedMotion, setReducedMotion] = useState(false);
  const shelvesRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const transportRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const [containerWidth, setContainerWidth] = useState(0);

  useEffect(() => {
    setMounted(true);
    try {
      const saved = localStorage.getItem("magentapress-view");
      if (VIEWS.includes(saved as View)) setView(saved as View);
    } catch { /* storage may be unavailable */ }
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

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
  const filtered = useMemo(() => filterProducts(searchProducts(base, query), {
    language: language || undefined,
    availability: availability || undefined,
    sort: sort as "popular" | "newest" | "price-asc" | "price-desc"
  }), [base, query, language, availability, sort]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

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

  const geometryFor = useCallback((product: ProductSummary): BookGeo => {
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
  }, [view, columns, containerWidth, mobile]);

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
  const changeFilter = (key: "language" | "availability" | "sort", value: string) => {
    if (key === "language") setLanguage(value);
    if (key === "availability") setAvailability(value as Availability | "");
    if (key === "sort") setSort(value);
    setPage(1);
    syncUrl({ [key]: value });
  };
  const reset = () => { setQuery(""); setLanguage(""); setAvailability(""); setSort("popular"); setPage(1); router.replace(window.location.pathname); };
  const changeView = (next: View) => {
    setView(next);
    try { localStorage.setItem("magentapress-view", next); } catch { /* storage may be unavailable */ }
  };

  const flightTarget = useCallback((current: Flight) => {
    const stage = stageRef.current;
    if (!stage) return { dx: 0, dy: 0, scale: 1 };
    const stageRect = stage.getBoundingClientRect();
    const aspect = current.geo.width / current.geo.height;
    const targetWidth = Math.min(280, stageRect.width * 0.8, stageRect.height * 0.78 * aspect);
    return {
      dx: stageRect.left + stageRect.width / 2 - (current.rect.left + current.rect.width / 2),
      dy: stageRect.top + stageRect.height / 2 - (current.rect.top + current.rect.height / 2),
      scale: targetWidth / current.geo.width
    };
  }, []);

  const openBook = (product: ProductSummary, trigger: HTMLElement) => {
    if (flight) return;
    const mini = trigger.querySelector<HTMLElement>(".rr-mini-position");
    const source = (mini || trigger).getBoundingClientRect();
    lastTriggerRef.current = trigger;
    setSceneState("loading");
    setOpened(false);
    setFlight({
      product,
      rect: { left: source.left, top: source.top, width: source.width, height: source.height },
      geo: geometryFor(product),
      spine: spineColorOf(product),
      pose: view === "spines" ? "spine" : "cover"
    });
    setPhase("opening");
  };
  const finishClose = useCallback(() => {
    setFlight(null);
    if (lastTriggerRef.current?.isConnected) lastTriggerRef.current.focus({ preventScroll: true });
    lastTriggerRef.current = null;
  }, []);
  const closeBook = useCallback(() => {
    setPhase(current => (current === "open" || current === "opening") ? "closing" : current);
  }, []);
  const addSelectedBook = () => {
    if (!flight || phase !== "open") return;
    addToCart(flight.product);
    if (flight.product.availability === "available") setPhase("added");
  };

  useEffect(() => {
    if (phase !== "opening" || !flight) return;
    const transport = transportRef.current;
    if (!transport) return;
    const solid = transport.querySelector<HTMLElement>(".rr-book-solid");
    const { dx, dy, scale } = flightTarget(flight);
    const duration = reducedMotion ? 0 : 640;
    const move = transport.animate([
      { transform: "translate3d(0,0,0) scale(1)", opacity: 1 },
      { offset: 0.78, transform: `translate3d(${dx}px,${dy - 36}px,0) scale(${scale * 1.03})`, opacity: 1 },
      { transform: `translate3d(${dx}px,${dy}px,0) scale(${scale})`, opacity: 1 }
    ], { duration, easing: FLIGHT_EASE, fill: "forwards" });
    const turn = solid?.animate([
      { transform: flight.pose === "spine" ? "rotateY(90deg) rotateX(0deg)" : "rotateY(-8deg) rotateX(0deg)" },
      { transform: "rotateY(-18deg) rotateX(3deg)" }
    ], { duration: duration + 30, easing: FLIGHT_EASE, fill: "forwards" });
    let cancelled = false;
    Promise.all([move.finished, turn?.finished ?? Promise.resolve()])
      .then(() => { if (!cancelled) setPhase("open"); })
      .catch(() => { /* animation cancelled */ });
    return () => { cancelled = true; move.cancel(); turn?.cancel(); };
  }, [phase, flight, reducedMotion, flightTarget]);

  useEffect(() => {
    if ((phase !== "closing" && phase !== "added") || !flight) return;
    const transport = transportRef.current;
    if (!transport) { finishClose(); return; }
    const solid = transport.querySelector<HTMLElement>(".rr-book-solid");
    const { dx, dy, scale } = flightTarget(flight);
    const pose = flight.pose === "spine" ? "rotateY(90deg) rotateX(0deg)" : "rotateY(-8deg) rotateX(0deg)";
    transport.style.transform = `translate3d(${dx}px,${dy}px,0) scale(${scale})`;
    transport.style.opacity = "1";
    if (solid) solid.style.transform = "rotateY(-18deg) rotateX(3deg)";
    const frame = requestAnimationFrame(() => {
      if (phase === "added") {
        const cartIcon = document.querySelector("a[href='/cart']")?.getBoundingClientRect();
        const targetX = cartIcon ? cartIcon.left + cartIcon.width / 2 : window.innerWidth - 60;
        const targetY = cartIcon ? cartIcon.top + cartIcon.height / 2 : 40;
        const move = transport.animate([
          { transform: transport.style.transform, opacity: 1 },
          { transform: `translate3d(${targetX - (flight.rect.left + flight.rect.width / 2)}px,${targetY - (flight.rect.top + flight.rect.height / 2)}px,0) scale(0.06)`, opacity: 0 }
        ], { duration: reducedMotion ? 0 : 480, easing: "cubic-bezier(.4,0,.3,1)", fill: "forwards" });
        move.finished.then(finishClose).catch(finishClose);
        return;
      }
      const move = transport.animate([
        { transform: transport.style.transform, opacity: 1 },
        { transform: "translate3d(0,0,0) scale(1)", opacity: 1 }
      ], { duration: reducedMotion ? 0 : 480, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" });
      const turn = solid?.animate([
        { transform: solid.style.transform },
        { transform: pose }
      ], { duration: reducedMotion ? 0 : 480, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" });
      Promise.all([move.finished, turn?.finished ?? Promise.resolve()]).then(finishClose).catch(finishClose);
    });
    return () => cancelAnimationFrame(frame);
  }, [phase, flight, reducedMotion, flightTarget, finishClose]);

  useEffect(() => {
    if (!flight) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [flight]);

  useEffect(() => {
    if (phase === "open" && flight) closeRef.current?.focus({ preventScroll: true });
  }, [phase, flight]);

  useEffect(() => {
    if (!flight || phase !== "open") return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") closeBook(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [flight, phase, closeBook]);

  const heading = category?.name || "The reading room";
  const description = category?.description;

  return <div className="reading-room">
    <div className="rr-introduction">
      <div>
        <p className="rr-eyebrow">Magenta Press — The reading room</p>
        <h1 className="rr-title">{heading}<span>.</span></h1>
        {description && <p className="rr-intro-copy">{description}</p>}
      </div>
      <p className="rr-interaction-note"><span>Hover to peek · Click a book to preview</span><br /><span className="rr-instruction-touch">Tap a book to preview</span></p>
    </div>

    <div className="rr-toolbar">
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
    </div>
    <div className="rr-filters">
      <label><span className="rr-control-label">Language</span>
        <select value={language} onChange={event => changeFilter("language", event.target.value)}>
          <option value="">All languages</option>
          {languages.map(item => <option key={item}>{item}</option>)}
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
      <label><span className="rr-control-label">Sort</span>
        <select value={sort} onChange={event => changeFilter("sort", event.target.value)}>
          <option value="popular">Popular</option>
          <option value="newest">Newest</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
        </select>
      </label>
      {(language || availability || query || sort !== "popular") && <button type="button" className="rr-text-button" onClick={reset}>Clear filters</button>}
    </div>

    {visible.length > 0 ? <div className="rr-shelves" data-view={view} ref={shelvesRef} style={{ "--columns": columns } as CSSProperties}>
      {(view === "spines" || view === "covers") && rows.map((row, rowIndex) => <div className="rr-shelf-row" key={`${safePage}-${rowIndex}`} role="group" aria-label={`Shelf ${rowIndex + 1}`}>
        <span className="rr-shelf-number" aria-hidden="true">{String(rowIndex + 1).padStart(2, "0")}</span>
        {row.map((product, index) => {
          const geo = geometryFor(product);
          return <div className="rr-book-slot" key={product.id} data-selected={flight?.product.id === product.id}>
            <button type="button" className="rr-slot-trigger" aria-label={`Preview ${product.title}`} aria-haspopup="dialog" title={product.title} onClick={event => openBook(product, event.currentTarget)}>
              <span className="rr-mini-position" style={{ "--book-w": `${geo.width}px`, "--book-h": `${geo.height}px` } as CSSProperties}>
                <BookSolid product={product} geo={geo} spine={spineColorOf(product)} priority={safePage === 1 && rowIndex === 0 && index < 6} />
              </span>
            </button>
            {product.availability !== "available" && <span className="rr-slot-badge">Unavailable</span>}
          </div>;
        })}
      </div>)}
      {view === "grid" && <div className="rr-card-grid">
        {visible.map((product, index) => {
          const geo = geometryFor(product);
          return <article className="rr-product-card" key={product.id} data-selected={flight?.product.id === product.id}>
            <button type="button" className="rr-card-stage rr-slot-trigger" aria-label={`Preview ${product.title}`} aria-haspopup="dialog" title={product.title} onClick={event => openBook(product, event.currentTarget)}>
              <span className="rr-mini-position" style={{ "--book-w": `${geo.width}px`, "--book-h": `${geo.height}px` } as CSSProperties}>
                <BookSolid product={product} geo={geo} spine={spineColorOf(product)} priority={safePage === 1 && index < 5} />
              </span>
            </button>
            <div className="rr-card-info">
              <h3>{product.title}</h3>
              <p className="rr-card-meta">{product.language} · {product.author}</p>
              <p className="rr-card-description">{product.shortDescription || "Publisher description not yet available."}</p>
              <div className="rr-card-footer">
                <span className="rr-price">{formatMoney(product.priceMinor, product.currency)}</span>
                <button type="button" className="rr-text-button" onClick={event => openBook(product, event.currentTarget.closest("article")!.querySelector(".rr-card-stage") as HTMLElement)}>Read more ↗</button>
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
          return <article className="rr-product-card rr-list-card" key={product.id} data-selected={flight?.product.id === product.id}>
            <button type="button" className="rr-card-stage rr-slot-trigger" aria-label={`Preview ${product.title}`} aria-haspopup="dialog" title={product.title} onClick={event => openBook(product, event.currentTarget)}>
              <span className="rr-mini-position" style={{ "--book-w": `${geo.width}px`, "--book-h": `${geo.height}px` } as CSSProperties}>
                <BookSolid product={product} geo={geo} spine={spineColorOf(product)} priority={safePage === 1 && index < 6} />
              </span>
            </button>
            <div className="rr-card-info">
              <h3>{product.title}</h3>
              <p className="rr-card-meta">{product.language} · {product.author}</p>
              <p className="rr-card-description">{product.shortDescription || "Publisher description not yet available."}</p>
              <div className="rr-card-footer">
                <span className="rr-price">{formatMoney(product.priceMinor, product.currency)}</span>
                <button type="button" className="rr-text-button" onClick={event => openBook(product, event.currentTarget.closest("article")!.querySelector(".rr-card-stage") as HTMLElement)}>Read more ↗</button>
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

    {totalPages > 1 && <nav className="rr-pagination" aria-label="Catalogue pages">
      <button className="icon-button" disabled={safePage === 1} onClick={() => { setPage(safePage - 1); window.scrollTo({ top: 0, behavior: "smooth" }); }} aria-label="Previous page"><ArrowLeft size={17} /></button>
      <div className="rr-pagination-pages">
        {Array.from({ length: totalPages }, (_, index) => index + 1).map(number => <button
          key={number} className={number === safePage ? "is-current" : ""} aria-current={number === safePage ? "page" : undefined}
          onClick={() => { setPage(number); window.scrollTo({ top: 0, behavior: "smooth" }); }}
        >{number}</button>)}
      </div>
      <button className="icon-button" disabled={safePage === totalPages} onClick={() => { setPage(safePage + 1); window.scrollTo({ top: 0, behavior: "smooth" }); }} aria-label="Next page"><ArrowRight size={17} /></button>
    </nav>}

    {mounted && flight && createPortal(<div className="rr-overlay" data-phase={phase} data-scene={sceneState}>
      <button type="button" className="rr-backdrop" aria-label="Close preview" onClick={closeBook} tabIndex={-1} />
      <div className="rr-dialog" role="dialog" aria-modal="true" aria-label={`Preview of ${flight.product.title}`}>
        <div className="rr-stage" ref={stageRef}>
          {sceneState !== "unavailable" && <BookDetailScene
            product={flight.product}
            opened={opened}
            reducedMotion={reducedMotion}
            onReady={() => setSceneState("ready")}
            onUnavailable={() => setSceneState("unavailable")}
          />}
          {sceneState === "unavailable" && <div className="rr-stage-fallback"><Image src={flight.product.image} alt="" fill sizes="280px" style={{ objectFit: "contain" }} /></div>}
        </div>
        <div className="rr-details">
          <button ref={closeRef} type="button" className="icon-button rr-close" onClick={closeBook} aria-label="Close preview"><X size={20} /></button>
          <p className="rr-eyebrow">Magenta Press edition</p>
          <h2 className="rr-detail-title">{flight.product.title}</h2>
          <p className="rr-detail-meta">{flight.product.author} — {flight.product.language} · {flight.product.type === "physical_book" ? "Physical book" : flight.product.type}</p>
          <p className="rr-detail-price">{formatMoney(flight.product.priceMinor, flight.product.currency)}</p>
          <p className="rr-detail-description">{flight.product.shortDescription || "The publisher's full description for this edition is on its product page."}</p>
          <div className="rr-detail-actions">
            {sceneState !== "unavailable" && <button type="button" className="button rr-open-toggle" onClick={() => setOpened(value => !value)} aria-pressed={opened}>
              <BookOpen size={16} aria-hidden="true" />{opened ? "Close the book" : "Open the book"}
            </button>}
            <button type="button" className="button rr-add-button" onClick={addSelectedBook} disabled={flight.product.availability !== "available"}>
              <ShoppingBag size={15} aria-hidden="true" />{flight.product.availability === "available" ? "Add to cart" : "Unavailable"}
            </button>
          </div>
          <Link className="rr-text-button" href={`/${flight.product.slug}`} onClick={() => setFlight(null)}>View full details ↗</Link>
        </div>
      </div>
      <div
        ref={transportRef}
        className="rr-flight"
        data-pose={flight.pose}
        aria-hidden="true"
        style={{ left: flight.rect.left, top: flight.rect.top, width: flight.rect.width, height: flight.rect.height }}
      >
        <div className="rr-flight-bob">
          <BookSolid product={flight.product} geo={flight.geo} spine={flight.spine} />
        </div>
      </div>
    </div>, document.body)}
  </div>;
}

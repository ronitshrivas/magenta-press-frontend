"use client";

import { TurningBook, useBookRotation, type Preview } from "./TurningBook";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ShoppingBag, BookOpen } from "lucide-react";
import { useStore } from "./StoreProvider";
import { bookFormat, displayTitle } from "./ProductCard";
import { formatProductPrice } from "@/lib/commerce";
import { api } from "@/lib/api";
import type { Product, ProductSummary } from "@/types";

export function LivingCollectionHero({ products }: { products: ProductSummary[] }) {
  const { addToCart, cms } = useStore();
  const [slide, setSlide] = useState(0);
  const swipe = useRef<{ id: number; x: number; y: number } | null>(null);
  const handledTouch = useRef(false);
  const [touching, setTouching] = useState(false);
  const [spread, setSpread] = useState(0);
  const open = spread > 0;
  const [previews, setPreviews] = useState<Record<string, Preview>>({});
  const rotation = useBookRotation(true);
  const { rotate, angle } = rotation;
  const select = (index: number) => {
    swipe.current = null;
    setTouching(false);
    rotate(0);
    setSpread(0);
    setSlide(index);
  };
  const count = products.length;
  const active = count ? slide % count : 0;
  const book = products[active];
  const slug = book?.slug;
  const preview = previews[slug];
  useEffect(() => {
    if (!slug || preview) return;
    let active = true;
    queueMicrotask(async () => {
      if (!active) return;
      try {
        const result = await api.get<Product>("books/" + encodeURIComponent(slug));
        if (!active || !result?.id) return;
        const { description, edition, publisher, binding } = result;
        setPreviews(current => ({ ...current, [slug]: { description, edition, publisher, binding } }));
      } catch { /* The catalogue summary is available offline. */ }
    });
    return () => { active = false; };
  }, [slug, preview]);

  useEffect(() => {
    if (touching || open || count < 2) return;
    const timer = window.setTimeout(() => {
      setSlide(current => (current + 1) % count);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [count, open, slide, touching]);

  if (!book) return null;
  const move = (step: number) => select((active + step + count) % count);

  return <section className="hero" aria-label="Featured books">
    <div className="land" />
    <div className="wrap scene">
      <div className="intro">
        <p className="eyebrow">Words for the life within</p>
        <h1>{cms.heroTitle && !/^(Wisdom, in every language\.?|Books across 15 languages)$/i.test(cms.heroTitle) ? cms.heroTitle : <>Books across<br /><em>15 languages</em></>}</h1>
        <p>Books that invite us to look beyond the familiar and discover a deeper way of seeing.</p>
      </div>
      <div id="stage" role="group" aria-label="Featured books, use left and right arrows to switch books or hold Shift to rotate" aria-roledescription="carousel" tabIndex={0}
        onKeyDown={event => {
          if (event.shiftKey && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
            event.preventDefault();
            rotate(angle.current + (event.key === "ArrowLeft" ? -30 : 30));
            return;
          }
          if (event.key === "Escape") select(active);
          if (event.key === "ArrowRight") move(1);
          if (event.key === "ArrowLeft") move(-1);
        }}>
        <div className={open ? "display spread-open" : "display"}
          onPointerDownCapture={event => {
            handledTouch.current = false;
            if (event.isPrimary && event.pointerType === "touch") {
              setTouching(true);
              swipe.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
            }
          }}
          onPointerCancel={() => { swipe.current = null; setTouching(false); }}
          onPointerUpCapture={event => {
            const from = swipe.current;
            if (!from || from.id !== event.pointerId) return;
            swipe.current = null;
            setTouching(false);
            const dx = event.clientX - from.x;
            const dy = event.clientY - from.y;
            // A browser can suppress the compatibility click immediately after a swipe.
            // Handle touch once here while leaving mouse and keyboard clicks intact.
            handledTouch.current = true;
            if (count > 1 && Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) {
              move(dx < 0 ? 1 : -1);
            } else if (Math.hypot(dx, dy) < 12 && event.target instanceof Element) {
              event.target.closest<HTMLButtonElement>("button.volume")?.click();
            }
          }}
          onClickCapture={event => {
            if (event.detail && handledTouch.current) {
              event.preventDefault();
              event.stopPropagation();
            }
          }}>
          {products.map((item, i) => <TurningBook key={item.id} book={item} preview={previews[item.slug]}
            position={(i + count - active) % count} onSelect={() => select(i)}
            spread={spread} setSpread={setSpread} rotation={rotation} />)}
        </div>
        {count > 1 && <div className="slider">
          <button className="ibtn circle" aria-label="Previous book" onClick={() => move(-1)}><ArrowLeft size={19} /></button>
          <span id="num">{String(active + 1).padStart(2, "0")}</span>
          <div className="track">{products.map((item, i) => <button key={item.id} aria-label={"Select " + item.title} aria-pressed={i === active} onClick={() => select(i)} />)}</div>
          {String(count).padStart(2, "0")}
          <button className="ibtn circle" aria-label="Next book" onClick={() => move(1)}><ArrowRight size={19} /></button>
        </div>}
      </div>
      <div id="selection" aria-live="polite" aria-atomic="true">
        <div className="featuretext" key={book.id}>
          <h2><Link href={"/" + book.slug}>{displayTitle(book)}</Link></h2>
          <div className="meta">{book.author}<span>•</span>{book.language}<span>•</span>{bookFormat(book)}<b>{formatProductPrice(book)}</b></div>
        </div>
        <div className="actions">
          <button className="btn primary" disabled={book.availability !== "available"} onClick={() => addToCart(book)}><ShoppingBag size={18} />Add to bag</button>
          <Link className="btn" href={"/" + book.slug}><BookOpen size={18} /> About book</Link>
        </div>
      </div>
    </div>
  </section>;
}

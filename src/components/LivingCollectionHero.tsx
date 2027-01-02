"use client";

import { BookArtwork } from "./BookArtwork";
import Image from "next/image";
import { imageUrl } from "@/lib/image-url";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ShoppingBag, BookOpen } from "lucide-react";
import { useStore } from "./StoreProvider";
import { BookCover, bookFormat, displayTitle } from "./ProductCard";
import { formatProductPrice } from "@/lib/commerce";
import { api } from "@/lib/api";
import type { Product, ProductSummary } from "@/types";

function excerpt(book: ProductSummary) {
  const text = book.shortDescription?.trim() || book.author;
  return text.length <= 145 ? text : text.slice(0, 144).replace(/\s+\S*$/, "") + "\u2026";
}

// Keep whole words together and reserve room for the page margins and folio.
function descriptionPages(text: string) {
  const pages: string[] = [];
  let page = "";
  for (const word of text.match(/\S{1,160}/gu) ?? []) {
    if (page && page.length + word.length > 172) {
      pages.push(page);
      page = "";
    }
    page = page ? page + " " + word : word;
  }
  if (page) pages.push(page);
  return pages;
}

type Preview = Pick<Product, "description" | "edition" | "publisher" | "binding">;

export function LivingCollectionHero({ products }: { products: ProductSummary[] }) {
  const { addToCart, cms } = useStore();
  const [slide, setSlide] = useState(0);
  const start = useRef<number | null>(null);
  const [spread, setSpread] = useState(0);
  const open = spread > 0;
  const [previews, setPreviews] = useState<Record<string, Preview>>({});
  const angle = useRef(0);
  const turn = useRef<HTMLSpanElement>(null);
  const rotate = (degrees: number) => {
    angle.current = degrees;
    if (!turn.current) return;
    turn.current.toggleAttribute("data-rotated", degrees % 360 !== 0);
    turn.current.style.setProperty("--drag-angle", degrees + "deg");
  };
  const drag = useRef<{ id: number; x: number; angle: number; width: number } | null>(null);
  const rotated = useRef(false);
  const select = (index: number) => {
    drag.current = null;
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
    if (open || count < 2) return;
    const interval = window.setInterval(() => {
      setSlide(current => (current + 1) % count);
    }, 5000);
    return () => window.clearInterval(interval);
  }, [count, open]);

  const description = preview?.description?.trim() || book?.shortDescription?.trim() || "";
  const pages = useMemo(() => descriptionPages(description), [description]);
  if (!book) return null;
  const edition = preview?.edition?.trim() || book.edition?.trim();
  const format = preview?.binding?.trim() || bookFormat(book);
  const titlePage = <span className="hero-page hero-title">
    <b>{displayTitle(book)}</b>
    <i>{book.author}</i>
    <small>{edition ? (/edition/i.test(edition) ? edition : "Edition " + edition) : book.language + " " + format}</small>
  </span>;
  const lastSpread = 1 + Math.ceil(pages.length / 2);
  const action = !open ? "Open" : spread >= lastSpread ? "Close" : "Turn page";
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
        <div className={open ? "display spread-open" : "display"} onPointerDown={event => { start.current = event.clientX; }}
          onPointerCancel={() => { start.current = null; }}
          onClickCapture={event => {
            const distance = start.current === null ? 0 : event.clientX - start.current;
            start.current = null;
            if (event.detail && Math.abs(distance) > 36) {
              event.preventDefault();
              event.stopPropagation();
              move(distance < 0 ? 1 : -1);
            }
          }}>
          {products.map((item, i) => {
            const position = (i + count - active) % count;
            return <button key={item.id} className={"volume pos" + position} data-spine={item.spineImage ? "true" : undefined}
              aria-label={(position ? "Feature " : action + " ") + item.title}
              aria-expanded={position ? undefined : open}
              title={position ? item.title : action + " or drag to rotate"}
              data-spread={position ? undefined : spread}
              onPointerDown={event => {
                if (position || !event.isPrimary || event.button !== 0) return;
                event.stopPropagation();
                start.current = null;
                rotated.current = false;
                event.currentTarget.setPointerCapture(event.pointerId);
                drag.current = { id: event.pointerId, x: event.clientX, angle: angle.current, width: event.currentTarget.offsetWidth };
              }}
              onPointerMove={event => {
                const from = drag.current;
                if (!from || from.id !== event.pointerId || position) return;
                const dx = event.clientX - from.x;
                if (!rotated.current && Math.abs(dx) < 5) return;
                rotated.current = true;
                rotate(from.angle + dx * 360 / from.width);
              }}
              onLostPointerCapture={() => { drag.current = null; }}
              onClick={event => {
                if (position) return select(i);
                if (event.detail && rotated.current) return;
                rotate(0);
                setSpread(spread >= lastSpread ? 0 : spread + 1);
              }}>
              {position ? <><BookCover product={item} priority />{position === 2 && item.spineImage && <span className="side-spine"><BookArtwork src={item.spineImage} /></span>}</> :
                <span className="hero-turn" ref={turn} aria-hidden="true">
                  <span className="hero-block">
                    <span className="hero-back">
                      {item.backImage ? <Image src={imageUrl(item.backImage)} fill sizes="280px" alt="" draggable={false} /> :
                        <><b>{displayTitle(item)}</b><small>{excerpt(item)}</small></>}
                    </span>
                    <span className="hero-edge" /><span className="hero-spine"><BookArtwork src={item.spineImage}>{displayTitle(item)}</BookArtwork></span>
                    {Array.from({ length: lastSpread }, (_, index) => {
                      // The front of each leaf is the right page. Its reverse becomes the next left page.
                      const pageNumber = index * 2 - 1;
                      const flipped = spread > index;
                      const tilt = index === 0 ? -179 : -176;
                      const depth = (lastSpread - index) * .65;
                      return <span key={index} className="hero-leaf"
                        style={{ transform: `rotateY(${flipped ? tilt : 0}deg) translateZ(${depth}px)` }}>
                        {index === 0 ? <BookCover product={item} priority /> : index === 1 ? titlePage :
                          <span className="hero-page hero-copy"><small>{pages[pageNumber - 2]}</small><i>{pageNumber - 1}</i></span>}
                        {index === 0 ?
                          <span className="hero-page hero-inside">
                            <i>{preview?.publisher || "Magenta Press"}</i>
                            {edition && <small>{item.language} &middot; {format}</small>}
                          </span> :
                          <span className="hero-page hero-inside hero-copy"><small>{pages[pageNumber - 1]}</small><i>{pageNumber}</i></span>}
                      </span>;
                    })}
                    {lastSpread === 1 ? titlePage :
                      <span className="hero-page hero-copy">
                        {pages.length % 2 === 0 && <><small>{pages[pages.length - 1]}</small><i>{pages.length}</i></>}
                      </span>}
                  </span>
                </span>}
            </button>;
          })}
        </div>
        <span className="sr-only" aria-live="polite">{spread === 1 ? [book.title, book.author, edition, book.language, format].filter(Boolean).join(", ") : open ? pages.slice((spread - 2) * 2, (spread - 1) * 2).join(" ") : ""}</span>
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

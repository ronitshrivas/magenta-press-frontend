"use client";

import { BookArtwork } from "./BookArtwork";
import Image from "next/image";
import { imageUrl } from "@/lib/image-url";
import { useMemo, useRef, type ButtonHTMLAttributes } from "react";
import { BookCover, bookFormat, displayTitle } from "./ProductCard";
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

export type Preview = Pick<Product, "description" | "edition" | "publisher" | "binding">;

export function useBookRotation(swipeOnTouch = false) {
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
  const handlers: ButtonHTMLAttributes<HTMLButtonElement> = {
    onPointerDown(event) {
      if (!event.isPrimary || event.button !== 0) return;
      rotated.current = false;
      if (event.pointerType === "touch" && swipeOnTouch) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      drag.current = { id: event.pointerId, x: event.clientX, angle: angle.current, width: event.currentTarget.offsetWidth };
    },
    onPointerMove(event) {
      const from = drag.current;
      if (!from || from.id !== event.pointerId) return;
      const dx = event.clientX - from.x;
      if (!rotated.current && Math.abs(dx) < 5) return;
      rotated.current = true;
      rotate(from.angle + dx * 360 / from.width);
    },
    onLostPointerCapture() { drag.current = null; },
  };
  return { turn, rotate, angle, rotated, handlers };
}

export function TurningBook({ book, preview, spread, setSpread, rotation, position = 0, onSelect }: {
  position?: number;
  onSelect?: () => void;
  book: ProductSummary;
  preview?: Preview;
  spread: number;
  setSpread: (value: number) => void;
  rotation: ReturnType<typeof useBookRotation>;
}) {
  const { turn, rotate, rotated, handlers } = rotation;
  const open = spread > 0;
  const description = preview?.description?.trim() || book.shortDescription?.trim() || "";
  const pages = useMemo(() => descriptionPages(description), [description]);
  if (position) return <>
    <button type="button" className={"volume pos" + position} data-spine={book.spineImage ? "true" : undefined}
      aria-label={"Feature " + book.title} title={book.title} onClick={onSelect}>
      <BookCover product={book} priority />
      {position === 2 && book.spineImage && <span className="side-spine"><BookArtwork src={book.spineImage} /></span>}
    </button>
  </>;
  const edition = preview?.edition?.trim() || book.edition?.trim();
  const format = preview?.binding?.trim() || bookFormat(book);
  const titlePage = <span className="hero-page hero-title">
    <b>{displayTitle(book)}</b>
    <i>{book.author}</i>
    <small>{edition ? (/edition/i.test(edition) ? edition : "Edition " + edition) : book.language + " " + format}</small>
  </span>;
  const lastSpread = 1 + Math.ceil(pages.length / 2);
  const action = !open ? "Open" : spread >= lastSpread ? "Close" : "Turn page";
  return <>
    <button type="button" className="volume pos0" data-spine={book.spineImage ? "true" : undefined}
      aria-label={action + " " + book.title} aria-expanded={open} data-spread={spread}
      title={action + " or drag to rotate"} {...handlers}
      onClick={event => {
        if (event.detail && rotated.current) return;
        rotate(0);
        setSpread(spread >= lastSpread ? 0 : spread + 1);
      }}>
      <span className="hero-turn" ref={turn} aria-hidden="true">
        <span className="hero-block">
          <span className="hero-back">
            {book.backImage ? <Image src={imageUrl(book.backImage)} fill sizes="280px" alt="" draggable={false} /> :
              <><b>{displayTitle(book)}</b><small>{excerpt(book)}</small></>}
          </span>
          <span className="hero-edge" /><span className="hero-spine"><BookArtwork src={book.spineImage}>{displayTitle(book)}</BookArtwork></span>
          {Array.from({ length: lastSpread }, (_, index) => {
            // The front of each leaf is the right page. Its reverse becomes the next left page.
            const pageNumber = index * 2 - 1;
            const flipped = spread > index;
            const tilt = index === 0 ? -179 : -176;
            const depth = (lastSpread - index) * .65;
            return <span key={index} className="hero-leaf"
              style={{ transform: `rotateY(${flipped ? tilt : 0}deg) translateZ(${depth}px)` }}>
              {index === 0 ? <BookCover product={book} priority /> : index === 1 ? titlePage :
                <span className="hero-page hero-copy"><small>{pages[pageNumber - 2]}</small><i>{pageNumber - 1}</i></span>}
              {index === 0 ?
                <span className="hero-page hero-inside">
                  <i>{preview?.publisher || "Magenta Press"}</i>
                  {edition && <small>{book.language} &middot; {format}</small>}
                </span> :
                <span className="hero-page hero-inside hero-copy"><small>{pages[pageNumber - 1]}</small><i>{pageNumber}</i></span>}
            </span>;
          })}
          {lastSpread === 1 ? titlePage :
            <span className="hero-page hero-copy">
              {pages.length % 2 === 0 && <><small>{pages[pages.length - 1]}</small><i>{pages.length}</i></>}
            </span>}
        </span>
      </span>
    </button>
    <span className="sr-only" aria-live="polite">{spread === 1 ? [book.title, book.author, edition, book.language, format].filter(Boolean).join(", ") : open ? pages.slice((spread - 2) * 2, (spread - 1) * 2).join(" ") : ""}</span>
  </>;
}

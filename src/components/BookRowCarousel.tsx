"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import type { ProductSummary } from "@/types";

const SCROLL_MS = 280;

export function BookRowCarousel({ products }: { products: ProductSummary[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef(0);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const update = () => {
      setCanPrev(track.scrollLeft > 8);
      setCanNext(track.scrollLeft + track.clientWidth < track.scrollWidth - 8);
    };
    update();
    track.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      track.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      cancelAnimationFrame(frameRef.current);
    };
  }, [products.length]);

  const scrollByPage = (direction: number) => {
    const track = trackRef.current;
    if (!track) return;
    const item = track.querySelector<HTMLElement>(".book-row-item");
    const stepSize = item ? item.offsetWidth : track.clientWidth;
    const max = track.scrollWidth - track.clientWidth;
    const target = Math.min(max, Math.max(0, Math.round(track.scrollLeft / stepSize) + direction) * stepSize);

    setCanPrev(target > 8);
    setCanNext(target < max - 8);

    cancelAnimationFrame(frameRef.current);
    const start = track.scrollLeft;
    const change = target - start;
    const startTime = performance.now();
    const step = (now: number) => {
      const elapsed = Math.min(1, (now - startTime) / SCROLL_MS);
      const eased = 1 - Math.pow(1 - elapsed, 3);
      track.scrollLeft = start + change * eased;
      if (elapsed < 1) frameRef.current = requestAnimationFrame(step);
    };
    frameRef.current = requestAnimationFrame(step);
  };

  if (!products.length) return null;

  return <div className="relative">
    <div ref={trackRef} className="book-row-track flex overflow-x-auto border-l border-t border-line">
      {products.map(product => <div key={product.id} className="book-row-item">
        <ProductCard product={product} />
      </div>)}
    </div>
    <button type="button" className="icon-button book-row-nav left-2" onClick={() => scrollByPage(-1)} disabled={!canPrev} aria-label="Previous books"><ChevronLeft size={20} /></button>
    <button type="button" className="icon-button book-row-nav right-2" onClick={() => scrollByPage(1)} disabled={!canNext} aria-label="Next books"><ChevronRight size={20} /></button>
  </div>;
}

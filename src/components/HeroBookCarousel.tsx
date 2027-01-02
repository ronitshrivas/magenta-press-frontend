"use client";

import { BookArtwork } from "./BookArtwork";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { imageUrl } from "@/lib/image-url";
import type { ProductSummary } from "@/types";

const SLOTS: Record<number, { x: string; z: number; rotateY: number; scale: number; opacity: number; zIndex: number }> = {
  [-2]: { x: "-135%", z: -340, rotateY: 42, scale: 0.62, opacity: 0.25, zIndex: 10 },
  [-1]: { x: "-72%", z: -180, rotateY: 38, scale: 0.8, opacity: 0.7, zIndex: 20 },
  0: { x: "0%", z: 0, rotateY: 0, scale: 1, opacity: 1, zIndex: 30 },
  1: { x: "72%", z: -180, rotateY: -38, scale: 0.8, opacity: 0.7, zIndex: 20 },
  2: { x: "135%", z: -340, rotateY: -42, scale: 0.62, opacity: 0.25, zIndex: 10 },
};
const HIDDEN_SLOT = { x: "0%", z: -420, rotateY: 0, scale: 0.5, opacity: 0, zIndex: 0 };
const AUTOPLAY_MS = 1800;

function wrapOffset(raw: number, count: number) {
  let offset = ((raw % count) + count) % count;
  if (offset > count / 2) offset -= count;
  return offset;
}

function Book3D({ product }: { product: ProductSummary }) {
  return <div className="book3d">
    <div className="book3d-face book3d-back"><BookArtwork src={product.backImage} /></div>
    <div className="book3d-face book3d-spine"><BookArtwork src={product.spineImage} /></div>
    <div className="book3d-face book3d-pages" />
    <div className="book3d-face book3d-cover">
      <Image src={imageUrl(product.image)} alt={`${product.title} cover`} fill sizes="(max-width: 640px) 45vw, 240px" className="object-contain" />
    </div>
  </div>;
}

export function HeroBookCarousel({ products }: { products: ProductSummary[] }) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = products.length;

  useEffect(() => {
    if (paused || reduceMotion || count < 2) return;
    const timer = setInterval(() => setActive(index => (index + 1) % count), AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [paused, reduceMotion, count]);

  if (!count) return null;

  const step = (direction: number) => setActive(index => (index + direction + count) % count);

  return <div className="w-full" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
    <div className="book-stage relative mx-auto h-[320px] sm:h-[420px]">
      {products.map((product, index) => {
        const offset = wrapOffset(index - active, count);
        const slot = SLOTS[offset] ?? HIDDEN_SLOT;
        const hidden = !(offset in SLOTS);
        return <motion.div
          key={product.id}
          className="absolute left-1/2 top-1/2 w-40 sm:w-56"
          style={{ translate: "-50% -50%", zIndex: slot.zIndex, transformStyle: "preserve-3d" }}
          initial={false}
          animate={{ x: slot.x, z: slot.z, rotateY: slot.rotateY, scale: slot.scale, opacity: slot.opacity }}
          transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 90, damping: 18 }}
          aria-hidden={hidden || undefined}
        >
          <motion.button
            type="button"
            className="book3d-sway block w-full cursor-pointer"
            onClick={() => offset === 0 ? router.push(`/${product.slug}`) : setActive(index)}
            aria-label={offset === 0 ? `View ${product.title}` : `Bring ${product.title} to front`}
            tabIndex={hidden ? -1 : 0}
            animate={reduceMotion ? undefined : { rotateY: [-10, 10, -10] }}
            transition={reduceMotion ? undefined : { duration: 9, repeat: Infinity, ease: "easeInOut" }}
          >
            <Book3D product={product} />
          </motion.button>
        </motion.div>;
      })}
      {count > 1 && <>
        <button type="button" className="icon-button book-nav left-0 sm:-left-4" onClick={() => step(-1)} aria-label="Previous book"><ChevronLeft size={20} /></button>
        <button type="button" className="icon-button book-nav right-0 sm:-right-4" onClick={() => step(1)} aria-label="Next book"><ChevronRight size={20} /></button>
      </>}
    </div>

    <div className="mt-5 text-center">
      <AnimatePresence mode="wait">
        <motion.h3
          key={products[active].id}
          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? undefined : { opacity: 0, y: -10 }}
          transition={{ duration: 0.15 }}
          className="editorial-title mx-auto max-w-md text-2xl sm:text-3xl"
        >
          <Link href={`/${products[active].slug}`} className="hover:text-action">{products[active].title}</Link>
        </motion.h3>
      </AnimatePresence>
    </div>
  </div>;
}

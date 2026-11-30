"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { ArrowLeft, ArrowRight, BookOpen, ShoppingBag, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useStore } from "@/components/StoreProvider";
import { formatMoney } from "@/lib/commerce";
import type { CmsSettings, ProductSummary } from "@/types";

const LivingBookScene = dynamic(() => import("@/components/LivingBookScene"), { ssr: false });
const GLOW_COLORS = ["#d8a99f", "#b8c9b7", "#e3bd91", "#c2b8d8", "#d8aaa1", "#b6cbd8", "#ddc892", "#cda9bc"];
const ACCENT_COLORS = ["#83143c", "#355c4d", "#9a583b", "#514873", "#863c38", "#496273", "#7b6136", "#653c56"];
const CYCLE_DELAY = 3600;
const SWAP_DELAY = 1050;

type Phase = 0 | 1 | 2 | 3;

export function LivingCollectionHero({ products, cms }: { products: ProductSummary[]; cms: CmsSettings }) {
  const { addToCart } = useStore();
  const [active, setActive] = useState(0);
  const [phase, setPhase] = useState<Phase>(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [sceneState, setSceneState] = useState<"loading" | "ready" | "unavailable">("loading");
  const book = products[active];
  const previous = products[(active - 1 + products.length) % products.length];
  const next = products[(active + 1) % products.length];
  const opened = phase === 2;

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      setReducedMotion(media.matches);
      if (media.matches) setPhase(0);
    };
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (reducedMotion || products.length < 2) return;
    const timer = window.setTimeout(() => {
      if (phase === 3) {
        setActive(index => (index + 1) % products.length);
        setPhase(0);
      } else setPhase(3);
    }, phase === 3 ? SWAP_DELAY : CYCLE_DELAY);
    return () => window.clearTimeout(timer);
  }, [phase, products.length, reducedMotion]);

  const select = (index: number) => {
    if (index === active) setPhase(value => value === 2 ? 1 : 2);
    else { setActive(index); setPhase(1); }
  };
  const step = (direction: number) => {
    setActive(index => (index + direction + products.length) % products.length);
    setPhase(1);
  };
  const toggleOpen = () => {
    setPhase(value => value === 2 ? 1 : 2);
  };
  const sceneStyle = useMemo(() => ({
    "--living-glow": GLOW_COLORS[active % GLOW_COLORS.length],
    "--living-accent": ACCENT_COLORS[active % ACCENT_COLORS.length]
  }) as React.CSSProperties, [active]);
  const titleParts = cms.heroTitle.split(/ (?=every language\.?)/i);

  if (!book) return null;

  return <section className={`living-hero phase-${phase} is-playing`} style={sceneStyle} aria-label="MagentaPress featured books">
    <div className="living-grain" aria-hidden="true" />
    <div className="shell living-main">
      <div className="living-copy">
        <div className="living-intro">
          <p className="living-kicker"><span aria-hidden="true" />Words for the life within</p>
          <h1 className="editorial-title living-title">{titleParts[0]}{titleParts.length > 1 && <><br /><em>{titleParts[1]}</em></>}</h1>
          <p className="living-intro-copy">Books that invite us to look beyond the familiar, and discover a deeper way of seeing.</p>
        </div>

        <div className="living-details" aria-live="polite">
          <div key={book.id} className="living-detail-enter">
            <p className="living-kicker">Featured title / {String(active + 1).padStart(2, "0")}</p>
            <h2 className="editorial-title living-book-title">{book.title}</h2>
            <p className="living-author">{book.author}<span aria-hidden="true"> — </span>{book.language}</p>
            <p className="living-price">{formatMoney(book.priceMinor, book.currency)}</p>
            <div className="living-actions">
              <button type="button" className="button living-open-button" onClick={toggleOpen} aria-pressed={opened}>
                {opened ? <X size={16} /> : <BookOpen size={16} />}{opened ? "Close the book" : "About Book"}
              </button>
              <button type="button" className="button living-cart-button" onClick={() => addToCart(book)} disabled={book.availability !== "available"}>
                <ShoppingBag size={15} />{book.availability === "available" ? "Add to cart" : "Unavailable"}
              </button>
            </div>
            <p className="sr-only">{book.shortDescription}</p>
          </div>
        </div>
      </div>

      <div className="living-gallery">
        <div className="living-gallery-top"><span>The living collection</span><span>{String(active + 1).padStart(2, "0")} / {String(products.length).padStart(2, "0")}</span></div>
        <div
          className="living-stage"
          tabIndex={0}
          role="group"
          aria-label="Interactive book gallery. Use left and right arrow keys to change books."
          onKeyDown={event => {
            if (event.key === "ArrowLeft") { event.preventDefault(); step(-1); }
            if (event.key === "ArrowRight") { event.preventDefault(); step(1); }
            if (event.key === "Escape" && opened) { event.preventDefault(); setPhase(1); }
          }}
        >
          <div className="living-stage-number" aria-hidden="true">{String(active + 1).padStart(2, "0")}</div>
          <div className="living-floor-shadow" aria-hidden="true" />
          <div className={`living-fallback${sceneState === "ready" ? " is-hidden" : ""}`} aria-hidden="true">
            {products.length > 1 && <div className="living-fallback-book living-fallback-left"><Image src={previous.image} alt="" fill sizes="180px" /></div>}
            <div className="living-fallback-book living-fallback-active"><Image src={book.image} alt="" fill priority={active === 0} sizes="(max-width: 768px) 48vw, 280px" /></div>
            {products.length > 1 && <div className="living-fallback-book living-fallback-right"><Image src={next.image} alt="" fill sizes="180px" /></div>}
          </div>
          {sceneState !== "unavailable" && <LivingBookScene
            products={products}
            active={active}
            phase={phase}
            opened={opened}
            playing={!reducedMotion}
            reducedMotion={reducedMotion}
            onSelect={select}
            onReady={() => setSceneState("ready")}
            onUnavailable={() => setSceneState("unavailable")}
          />}
        </div>
        <div className="living-gallery-bottom">
          <p>{opened ? "Explore the story · drag to rotate" : "A collection to discover · drag to explore"}</p>
          <div className="living-controls">
            <button type="button" onClick={() => step(-1)} aria-label="Previous book"><ArrowLeft size={18} /></button>
            <button type="button" onClick={() => step(1)} aria-label="Next book"><ArrowRight size={18} /></button>
          </div>
        </div>
      </div>
    </div>

    <div className="shell living-rail" aria-label="Select a featured book">
      {products.map((product, index) => <button
        type="button"
        key={product.id}
        className={index === active ? "is-current" : ""}
        aria-pressed={index === active}
        aria-label={`${index === active ? "Open or close" : "Select"} ${product.title}`}
        onClick={() => select(index)}
      >
        <span className="living-rail-image"><Image src={product.image} alt="" fill sizes="45px" /></span>
        <span className="living-rail-copy"><small>{String(index + 1).padStart(2, "0")}</small><strong>{product.title}</strong></span>
      </button>)}
    </div>
    <div className="shell living-footer"><span>Thoughtfully published. Carefully produced.</span><span>A world of wisdom, one book at a time.</span></div>
  </section>;
}

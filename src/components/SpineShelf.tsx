"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { BookOpen, Pointer } from "lucide-react";
import { BookArtwork } from "./BookArtwork";
import { displayTitle } from "./ProductCard";
import { coverUrl } from "@/lib/image-url";
import { formatProductPrice } from "@/lib/commerce";
import type { ProductSummary } from "@/types";
import styles from "./SpineShelf.module.css";

const cloth = ["#5e2339", "#274940", "#914334", "#30344a", "#875426", "#3d5560", "#603144"];
const sizes = [0.94, 1, 0.91, 0.97, 0.93, 0.99, 0.96];

function Plank({ first }: { first: boolean }) {
  return <span className={styles.plank} aria-hidden="true">
    {first && <span className={styles.ribbon}><BookOpen size={15} /></span>}
  </span>;
}

const hintKey = "magentapress-spine-hint-v1";
let hintSeen = false;

function ShelfHint() {
  const anchor = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const target = anchor.current?.parentElement;
    if (!target || hintSeen) return;
    try { if (localStorage.getItem(hintKey)) return; } catch { /* Private browsing */ }

    let timer: number | undefined;
    const dismiss = () => setVisible(false);
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < .5 || hintSeen) return;
      observer.disconnect();
      hintSeen = true;
      try { localStorage.setItem(hintKey, "1"); } catch { /* Remember in memory instead. */ }
      setVisible(true);
      timer = window.setTimeout(dismiss, 4200);
      document.addEventListener("pointerdown", dismiss, { once: true });
      document.addEventListener("keydown", dismiss, { once: true });
    }, { threshold: 0.5 });
    observer.observe(target);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", dismiss);
    };
  }, []);

  return <span ref={anchor} className={styles.hint} role="status">
    {visible && <span><Pointer size={23} aria-hidden="true" />Tap a book to see its cover</span>}
  </span>;
}

export function SpineShelf({ books, featured = false, width = 0 }: {
  books: ProductSummary[]; featured?: boolean; width?: number;
}) {
  const [selected, setSelected] = useState<string>();
  const shelf = useRef<HTMLDivElement>(null);
  const active = books.find(book => book.id === selected);
  const columns = featured ? Math.max(1, books.length) : width && width <= 610 ? 13 : 26;

  useEffect(() => {
    if (!active) return;
    const link = shelf.current?.querySelector<HTMLElement>("[aria-current]");
    if (!link) return;
    const port = link.closest<HTMLElement>("." + styles.port);
    if (!port) return;
    const center = () => {
      if (port.scrollWidth > port.clientWidth) {
        port.scrollLeft = link.offsetLeft + (link.offsetWidth - port.clientWidth) / 2;
      }
    };
    const closeOutside = (event: MouseEvent) => {
      if (event.target instanceof Node && !link.contains(event.target)) setSelected(undefined);
    };
    const resize = new ResizeObserver(center);
    resize.observe(link);
    resize.observe(port);
    document.addEventListener("click", closeOutside, true);
    return () => {
      resize.disconnect();
      document.removeEventListener("click", closeOutside, true);
    };
  }, [active, columns]);

  return <div ref={shelf} className={featured ? styles.shelf : styles.library}>
    {Array.from({ length: Math.ceil(books.length / columns) }, (_, row) =>
      <div className={styles.row} key={row}>
        {!featured && <div className={styles.number} aria-hidden="true" />}
        <div className={styles.port}>
          <div className={styles.rack}>
            {books.slice(row * columns, (row + 1) * columns).map((book, index) => {
              const open = book.id === active?.id;
              const title = displayTitle(book);
              const label = [title, book.language, formatProductPrice(book), book.availability !== "available" && "Unavailable"].filter(Boolean).join(" \u00b7 ");
              return (
                <Link key={book.id} href={"/" + book.slug} prefetch={false} className={styles.slot}
                  aria-current={open ? "true" : undefined}
                  onKeyDown={event => { if (event.key === "Escape") setSelected(undefined); }}
                  aria-label={(!open ? "Preview " : "View ") + label}
                  style={{ "--scale": sizes[index % sizes.length], "--cloth": cloth[index % cloth.length] } as CSSProperties}
                  onClick={event => {
                    if (open || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                    event.preventDefault();
                    setSelected(book.id);
                  }}>
                  <span className={styles.binding} aria-hidden="true">
                    <span className={styles.edge}>
                      <BookArtwork src={book.spineImage}>
                        <span className={styles.title}>{title}</span><i>m</i>
                      </BookArtwork>
                    </span>
                    <span className={styles.cover}>
                      {(featured || open) && <BookArtwork src={coverUrl(book)}><strong>{title}</strong></BookArtwork>}
                    </span>
                  </span>
                  <span className={styles.tip} aria-hidden="true">{label}</span>
                </Link>
              );
            })}
          </div>
        </div>
        <Plank first={row === 0} />
        {row === 0 && <ShelfHint />}
      </div>
    )}
  </div>;
}

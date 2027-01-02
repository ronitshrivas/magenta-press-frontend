"use client";

import { Fragment, useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { BookOpen } from "lucide-react";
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

export function SpineShelf({ books, featured = false }: { books: ProductSummary[]; featured?: boolean }) {
  const [selected, setSelected] = useState<string>();
  const active = featured ? books.find(book => book.id === selected) ?? books[Math.floor(books.length / 2)] : undefined;
  const port = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = port.current;
    if (!node || !active) return;
    const center = () => {
      const link = node.querySelector<HTMLElement>("[aria-current]");
      if (link && node.scrollWidth > node.clientWidth) {
        node.scrollLeft = link.offsetLeft + (link.offsetWidth - node.clientWidth) / 2;
      }
    };
    center();
    const link = node.querySelector<HTMLElement>("[aria-current]");
    if (!link) return;
    const resize = new ResizeObserver(center);
    resize.observe(link);
    resize.observe(node);
    return () => resize.disconnect();
  }, [active]);

  return <div className={styles.shelf}>
    <div className={featured ? styles.port : styles.library} ref={port}>
      <div className={featured ? styles.rack : styles.rows}>
        {books.map((book, index) => {
          const open = book.id === active?.id;
          const title = displayTitle(book);
          const label = [title, book.language, formatProductPrice(book), book.availability !== "available" && "Unavailable"].filter(Boolean).join(" · ");
          return <Fragment key={book.id}>
            {!featured && index % 6 === 0 && <div className={styles.marker} aria-hidden="true">
              <span className={styles.number} /><Plank first={index === 0} />
            </div>}
            <Link href={"/" + book.slug} prefetch={false} className={styles.slot}
              aria-current={open ? "true" : undefined}
              aria-label={(featured && !open ? "Preview " : "View ") + label}
              style={{ "--scale": sizes[index % sizes.length], "--cloth": cloth[index % cloth.length] } as CSSProperties}
              onClick={event => {
                if (!featured || open || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                setSelected(book.id);
              }}>
              <span className={styles.binding} aria-hidden="true">
                <span className={styles.edge}>
                  <BookArtwork src={book.spineImage}>
                    <span className={styles.title}>{title}</span><i>m</i>
                  </BookArtwork>
                </span>
                {featured && <span className={styles.cover}>
                  <BookArtwork src={coverUrl(book)}><strong>{title}</strong></BookArtwork>
                </span>}
              </span>
              <span className={styles.tip} aria-hidden="true">{label}</span>
            </Link>
          </Fragment>;
        })}
      </div>
    </div>
    {featured && <Plank first />}
  </div>;
}

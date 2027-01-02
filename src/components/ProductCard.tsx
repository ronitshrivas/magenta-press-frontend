"use client";

import Image from "next/image";
import Link from "next/link";
import { Heart, ShoppingBag } from "lucide-react";
import { formatProductPrice, formatMoney } from "@/lib/commerce";
import { coverIndex, coverUrl } from "@/lib/image-url";
import { useStore } from "@/components/StoreProvider";
import type { ProductSummary } from "@/types";


const formats = { ebook: "E-book", physical_book: "Paperback", audiobook: "Audiobook", digital: "Digital", dvd: "DVD", cd: "CD", usb: "USB" };

export const bookFormat = (book: ProductSummary) => formats[book.type] ?? book.type;
export const displayTitle = (book: ProductSummary) => book.title.replace(/ (?:- (English|Punjabi)|\(English\)|- A Novel by Sri M)$/i, "");

export function BookCover({ product, priority }: { product: ProductSummary; priority?: boolean }) {
  return <span className={"cover art" + coverIndex(product)}>
    <Image src={coverUrl(product)} alt="" draggable={false} fill sizes="(max-width: 720px) 35vw, 280px" priority={priority} />
  </span>;
}

export function ProductCard({ product, priority = false }: { product: ProductSummary; priority?: boolean }) {
  const { addToCart, toggleWishlist, wishlist } = useStore();
  const saved = wishlist.includes(product.id);
  const tint = coverIndex(product) >= 0 ? coverIndex(product) : (Number(product.id) % 7 || 0);
  return <div className="press book-tile"><article className="card">
    <Link prefetch={false} href={"/" + product.slug} className={"art bg" + tint} aria-label={"View " + product.title}>
      <BookCover product={product} priority={priority} />
      {product.availability !== "available" && <span className="badge absolute bottom-2 left-2 bg-paper">Unavailable</span>}
    </Link>
    <button className={"ibtn wish" + (saved ? " on" : "")} onClick={() => toggleWishlist(product.id)}
      aria-label={(saved ? "Remove from wishlist, " : "Save to wishlist, ") + product.title} aria-pressed={saved}><Heart size={18} /></button>
    <p className="cap">{product.language}<span>·</span>{bookFormat(product)}</p>
    <h3><Link prefetch={false} href={"/" + product.slug}>{displayTitle(product)}</Link></h3>
    <p className="by">{product.author}</p>
    <div className="spread">
      <strong>{formatProductPrice(product)}
        {product.mrp != null && product.mrp * 100 > product.priceMinor && <del className="ml-2 text-xs muted">{formatMoney(Math.round(product.mrp * 100), product.currency)}</del>}
      </strong>
      <button className="ibtn tinybag" onClick={() => addToCart(product)} disabled={product.availability !== "available"} aria-label={"Add " + product.title + " to cart"}><ShoppingBag size={18} /></button>
    </div>
  </article></div>;
}

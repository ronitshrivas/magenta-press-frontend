"use client";

import Image from "next/image";
import Link from "next/link";
import { Heart, ShoppingBag } from "lucide-react";
import { formatMoney } from "@/lib/commerce";
import { imageUrl } from "@/lib/image-url";
import { useStore } from "@/components/StoreProvider";
import type { ProductSummary } from "@/types";

export function ProductCard({ product, priority = false }: { product: ProductSummary; priority?: boolean }) {
  const { addToCart, toggleWishlist, wishlist } = useStore();
  const saved = wishlist.includes(product.id);
  return <article className="product-cell group">
    <Link href={`/${product.slug}`} className="product-image-wrap" aria-label={`View ${product.title}`}>
      <Image src={imageUrl(product.image)} alt={`${product.title} cover`} fill sizes="(max-width: 767px) 45vw, (max-width: 1100px) 30vw, 22vw" priority={priority} />
      {product.availability !== "available" && <span className="badge absolute left-3 top-3 bg-paper">Unavailable</span>}
    </Link>
    <div className="flex min-h-[112px] flex-col">
      <p className="product-meta mb-1">{product.language}</p>
      <h3 className="product-title"><Link href={`/${product.slug}`}>{product.title}</Link></h3>
      <p className="product-meta mt-2">By {product.author}</p>
    </div>
    <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3">
      <span className="price">{formatMoney(product.priceMinor, product.currency)}</span>
      <div className="flex items-center">
        <button className="icon-button" onClick={() => toggleWishlist(product.id)} aria-label={saved ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`} aria-pressed={saved}>
          <Heart size={18} fill={saved ? "currentColor" : "none"} />
        </button>
        <button className="icon-button" onClick={() => addToCart(product)} disabled={product.availability !== "available"} aria-label={`Add ${product.title} to cart`}>
          <ShoppingBag size={18} />
        </button>
      </div>
    </div>
  </article>;
}

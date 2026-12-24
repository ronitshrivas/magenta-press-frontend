"use client";

import Link from "next/link";
import BookDetail from "@/components/BookDetail";
import { ProductCard } from "@/components/ProductCard";
import { useStore } from "@/components/StoreProvider";
import type { Product, ProductSummary } from "@/types";

export function ProductDetail({ product, related }: { product: Product; related: ProductSummary[] }) {
  const { addToCart } = useStore();

  return (
    <>
      <BookDetail
        product={product}
        formatLabel={product.binding || product.edition || undefined}
        description={product.description}
        isbn={product.isbn13 || product.isbn10 || undefined}
        onAddToBag={(item, quantity) => addToCart(item, quantity)}
      />
      {related.length > 0 && (
        <section className="shell section-space">
          <div className="mb-8 flex items-end justify-between">
            <div>
              <p className="eyebrow muted">Continue exploring</p>
              <h2 className="editorial-title mt-3 text-4xl">Related books</h2>
            </div>
            <Link href={`/shop/${product.category}`} className="hidden items-center gap-2 text-sm sm:flex">
              View all
            </Link>
          </div>
          <div className="grid grid-cols-2 border-l border-t border-line md:grid-cols-4">
            {related.slice(0, 4).map(item => <ProductCard key={item.id} product={item} />)}
          </div>
        </section>
      )}
    </>
  );
}

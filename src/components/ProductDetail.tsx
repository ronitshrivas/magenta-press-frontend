"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import BookDetail from "@/components/BookDetail";
import { ProductCard } from "@/components/ProductCard";
import { ProductEngagement } from "@/components/ProductEngagement";
import { useStore } from "@/components/StoreProvider";
import { api } from "@/lib/api";
import type { Product, ProductSummary } from "@/types";

export function ProductDetail({ product: initialProduct, related }: { product: Product; related: ProductSummary[] }) {
  const { addToCart, currency, products } = useStore();
  const [product, setProduct] = useState(initialProduct);

  useEffect(() => {
    setProduct(initialProduct);
  }, [initialProduct]);

  useEffect(() => {
    if ((product.currency || "INR").toUpperCase() === currency) return;
    let active = true;
    api.get<Product>(`books/${encodeURIComponent(initialProduct.slug)}?currency=${encodeURIComponent(currency)}`)
      .then(updated => { if (active && updated?.id) setProduct(updated); })
      .catch(() => undefined);
    return () => { active = false; };
  }, [currency, initialProduct.slug, product.currency]);

  // Prefer currency-matched summaries from the store for related titles.
  const localizedRelated = related.map(item => products.find(p => p.id === item.id) || item);

  return (
    <>
      <BookDetail
        product={product}
        formatLabel={product.binding || product.edition || undefined}
        description={product.description}
        isbn={product.isbn13 || product.isbn10 || undefined}
        onAddToBag={(item, quantity) => addToCart(item, quantity)}
      />
      <ProductEngagement bookId={product.id} title={product.title} />
      {localizedRelated.length > 0 && (
        <section className="shell section-space">
          <div className="mb-8 flex items-end justify-between">
            <div>
              <p className="eyebrow muted">Continue exploring</p>
              <h2 className="type-section mt-2">Related books</h2>
            </div>
            <Link href={`/shop/${product.category}`} className="hidden items-center gap-2 text-sm sm:flex">
              View all
            </Link>
          </div>
          <div className="grid grid-cols-2 border-l border-t border-line md:grid-cols-4">
            {localizedRelated.slice(0, 4).map(item => <ProductCard key={item.id} product={item} />)}
          </div>
        </section>
      )}
    </>
  );
}

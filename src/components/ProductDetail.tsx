"use client";

import Link from "next/link";
import BookDetail from "@/components/BookDetail";
import { ProductCard } from "@/components/ProductCard";
import { useStore } from "@/components/StoreProvider";
import { storefrontPrice } from "@/lib/commerce";
import type { Product, ProductSummary } from "@/types";

export function ProductDetail({ product: initialProduct, related }: { product: Product; related: ProductSummary[] }) {
  const { addToCart, currency, products, catalogue } = useStore();
  const listed = catalogue.find(item => item.id === initialProduct.id);
  const product = storefrontPrice(listed ? {
    ...initialProduct, price: listed.price, priceMinor: listed.priceMinor, mrp: listed.mrp,
    priceUsd: listed.priceUsd ?? initialProduct.priceUsd,
    priceMinorUsd: listed.priceMinorUsd ?? (listed.priceUsd == null ? initialProduct.priceMinorUsd : null),
  } : initialProduct, currency);
  const localizedRelated = related.map(item => products.find(p => p.id === item.id) || storefrontPrice(item, currency));

  return (
    <>
      <BookDetail
        product={product}
        formatLabel={product.binding || undefined}
        description={product.description}
        onAddToBag={(item, quantity) => addToCart(item, quantity)}
      />
      {product.description?.trim() && (
        <section className="border-y border-line bg-surface/40" aria-labelledby="book-description-title">
          <div className="shell grid gap-7 py-12 sm:py-16 lg:grid-cols-[minmax(220px,0.72fr)_minmax(0,1.8fr)] lg:gap-16 lg:py-24">
            <header className="lg:pt-1">
              <p className="eyebrow text-action">The book</p>
              <h2 id="book-description-title" className="type-section mt-3 max-w-sm">About this book</h2>
              <span className="mt-6 block h-px w-12 bg-action/70" aria-hidden="true" />
            </header>
            <div className="min-w-0 border-t border-line pt-6 text-base leading-8 sm:text-lg sm:leading-9 lg:border-l lg:border-t-0 lg:pl-12 lg:pt-0">
              <div className="prose-content max-w-[68ch]">{product.description}</div>
            </div>
          </div>
        </section>
      )}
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
          <div className="grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-4">
            {localizedRelated.slice(0, 4).map(item => <ProductCard key={item.id} product={item} />)}
          </div>
        </section>
      )}
    </>
  );
}

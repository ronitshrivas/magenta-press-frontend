"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { ProductCard } from "@/components/ProductCard";

export default function WishlistPage() {
  const { products, wishlist } = useStore();
  const saved = products.filter(product => wishlist.includes(product.id));
  return <section><p className="eyebrow muted">Saved for later</p><h2 className="editorial-title mt-3 text-4xl">Your wishlist</h2>{saved.length ? <div className="mt-8 grid grid-cols-2 border-l border-t border-line xl:grid-cols-3">{saved.map(product => <ProductCard key={product.id} product={product} />)}</div> : <div className="mt-8 border-y border-line py-16 text-center"><Heart className="mx-auto muted" /><h3 className="editorial-title mt-4 text-3xl">Keep a few books in mind.</h3><p className="mx-auto mt-3 max-w-sm text-sm muted">Use the heart on any publication to save it to this list.</p><Link href="/shop/books" className="button button-primary mt-6">Explore books</Link></div>}</section>;
}

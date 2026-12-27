"use client";

import Link from "next/link";
import { ArrowRight, Heart } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { ProductCard } from "@/components/ProductCard";

export default function WishlistPage() {
  const { products, wishlist } = useStore();
  const saved = products.filter(product => wishlist.includes(product.id));
  return <section>
    <div className="account-title">
      <div><p className="eyebrow">Saved books</p><h2>Wishlist</h2></div>
      <Link href="/shop/books">Browse books <ArrowRight size={16} /></Link>
    </div>
    {saved.length ? <div className="catalogue-books">{saved.map(product => <ProductCard key={product.id} product={product} />)}</div>
      : <div className="account-empty"><Heart size={31} /><h3>Your wishlist is empty</h3><p>Tap the heart on a book to save it for later.</p>
        <Link href="/shop/books" className="button button-secondary">Browse books <ArrowRight size={16} /></Link>
      </div>}
  </section>;
}

"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ArrowRight } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { LivingCollectionHero } from "@/components/LivingCollectionHero";
import { ProductCard } from "@/components/ProductCard";

export function HomeExperience() {
  const { products, cms } = useStore();
  const featured = useMemo(() => cms.featuredProductIds
    .map(id => products.find(product => product.id === id))
    .filter((product): product is NonNullable<typeof product> => Boolean(product))
    .slice(0, 8), [cms.featuredProductIds, products]);
  const hero = products.find(product => product.id === "8301") || products[0];
  const latest = useMemo(() => [...products].sort((a, b) => Number(b.id) - Number(a.id)).slice(0, 8), [products]);
  const livingCollection = useMemo(() => ["8078", "8141", "8239", "8300", "8256"]
    .map(id => products.find(product => product.id === id))
    .filter((product): product is NonNullable<typeof product> => Boolean(product)), [products]);
  const heroBooks = livingCollection.length === 5 ? livingCollection : (featured.length ? featured : latest.slice(0, 6));
  if (!hero) return null;

  return <>
    <LivingCollectionHero products={heroBooks} cms={cms} />

    <section className="section-space">
      <div className="shell">
        <div className="mb-9"><p className="eyebrow muted">Recently added to the catalogue</p><h2 className="editorial-title mt-3 text-4xl md:text-5xl">New on the shelf</h2></div>
        <div className="grid grid-cols-2 border-l border-t border-line md:grid-cols-4">{latest.map(product => <ProductCard key={product.id} product={product} />)}</div>
      </div>
    </section>

    <section className="border-y border-line bg-surface">
      <div className="shell py-12 text-center md:py-20">
        <p className="eyebrow">About Sri M</p>
        <blockquote className="editorial-title mx-auto mt-5 max-w-3xl text-4xl leading-tight md:text-5xl">“Spiritual evolution is not diverse from regular living.”</blockquote>
        <p className="mx-auto mt-6 max-w-lg muted">Spiritual guide, social reformer and educationist, Sri M’s transformational journey — from a young boy to a living yogi — is a fascinating story of discipline, inquiry and service.</p>
        <Link href="/page/about" className="button button-secondary mt-8">Read his story<ArrowRight size={16} /></Link>
      </div>
    </section>
  </>;
}

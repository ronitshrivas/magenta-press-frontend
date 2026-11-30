"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ArrowRight, Headphones, Play } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { LivingCollectionHero } from "@/components/LivingCollectionHero";
import { BookRowCarousel } from "@/components/BookRowCarousel";
import { ProductCard } from "@/components/ProductCard";
import { publicSamples } from "@/lib/defaults";

export function HomeExperience() {
  const { products, cms, categories } = useStore();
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
        <div className="mb-9 flex items-end justify-between gap-5"><div><p className="eyebrow muted">Editor’s selection</p><h2 className="editorial-title mt-3 text-4xl md:text-5xl">Books to begin with</h2></div><Link href="/shop/books" className="hidden items-center gap-2 text-sm hover:text-action sm:flex">View all books<ArrowRight size={16} /></Link></div>
        <BookRowCarousel products={(featured.length ? featured : products.slice(0, 8)).filter((product): product is NonNullable<typeof product> => Boolean(product))} />
        <Link href="/shop/books" className="button button-secondary mt-6 w-full sm:hidden">View all books<ArrowRight size={16} /></Link>
      </div>
    </section>

    <section className="section-space">
      <div className="shell">
        <div className="mb-9"><p className="eyebrow muted">Recently added to the catalogue</p><h2 className="editorial-title mt-3 text-4xl md:text-5xl">New on the shelf</h2></div>
        <div className="grid grid-cols-2 border-l border-t border-line md:grid-cols-4">{latest.map(product => <ProductCard key={product.id} product={product} />)}</div>
      </div>
    </section>

    <section className="border-y border-line bg-surface">
      <div className="shell grid md:grid-cols-2">
        <div className="border-b border-line py-12 md:border-b-0 md:border-r md:py-20 md:pr-16">
          <p className="eyebrow">Free samples</p><h2 className="editorial-title mt-4 text-4xl md:text-5xl">Listen. Watch. Begin.</h2><p className="mt-5 max-w-md muted">A small selection of publicly available audio and video from the MagentaPress library.</p>
          <div className="mt-8 divide-y divide-line border-y border-line">
            {publicSamples.map(sample => <a key={sample.url} href={sample.url} target="_blank" rel="noreferrer" className="group flex min-h-20 items-center gap-4 py-4"><span className="grid h-11 w-11 place-items-center border border-line">{sample.type === "video" ? <Play size={18} /> : <Headphones size={18} />}</span><span className="flex-1"><span className="block font-editorial text-2xl">{sample.title}</span><span className="text-xs muted">{sample.format}</span></span><ArrowRight size={17} className="transition-transform group-hover:translate-x-1" /></a>)}
          </div>
        </div>
        <div className="py-12 md:py-20 md:pl-16">
          <p className="eyebrow">About Sri M</p><blockquote className="editorial-title mt-5 text-4xl leading-tight md:text-5xl">“Spiritual evolution is not diverse from regular living.”</blockquote>
          <p className="mt-6 max-w-lg muted">Spiritual guide, social reformer and educationist, Sri M’s transformational journey — from a young boy to a living yogi — is a fascinating story of discipline, inquiry and service.</p>
          <Link href="/page/about-sri-m" className="button button-secondary mt-8">Read his story<ArrowRight size={16} /></Link>
        </div>
      </div>
    </section>

    <section className="shell section-space">
      <p className="eyebrow muted">Browse the collection</p>
      <div className="mt-6 grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-5">
        {categories.map(category => <Link key={category.id} href={`/shop/${category.slug}`} className="group min-h-40 bg-paper p-6"><span className="editorial-title text-3xl">{category.name}</span><span className="mt-5 flex items-center justify-between text-sm muted">{category.productCount ? `${category.productCount} titles` : "Catalogue status"}<ArrowRight size={16} className="transition-transform group-hover:translate-x-1" /></span></Link>)}
      </div>
    </section>
  </>;
}



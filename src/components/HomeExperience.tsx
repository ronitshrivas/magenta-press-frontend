"use client";

import Link from "next/link";
import Image from "next/image";
import { useMemo } from "react";
import { ArrowRight } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { LivingCollectionHero } from "@/components/LivingCollectionHero";
import { ReadingRoom } from "@/components/ReadingRoom";
import { imageUrl } from "@/lib/image-url";
import type { NewsPostSummary } from "@/types";

export function HomeExperience({ news }: { news: NewsPostSummary[] }) {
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

    <section className="border-y border-line bg-[#f5efe3]">
      <div className="shell py-10 md:py-14"><ReadingRoom shelfOnly initialSort="newest" /></div>
    </section>

    <section className="shell section-space">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow muted">From MagentaPress</p><h2 className="editorial-title mt-3 text-4xl md:text-5xl">News & stories</h2></div></div>
      {news.length ? <div className="grid gap-6 border-t border-line pt-7 md:grid-cols-3">{news.map(post => <article key={post.id} className="group min-w-0">
        <Link href={`/news/${post.slug}`} className="block">{post.coverImage && <div className="relative mb-4 aspect-[16/10] overflow-hidden bg-surface"><Image src={imageUrl(post.coverImage)} alt="" fill sizes="(max-width: 768px) 100vw, 33vw" unoptimized={post.coverImage.startsWith("/uploads/")} className="object-cover transition-transform duration-500 group-hover:scale-[1.025]" /></div>}
          <div className="flex flex-wrap gap-2">{post.tags.slice(0, 2).map(tag => <span key={tag} className="eyebrow text-[10px] muted">{tag}</span>)}</div>
          <h3 className="editorial-title mt-3 text-2xl group-hover:text-action">{post.title}</h3>
          {post.excerpt && <p className="mt-3 line-clamp-3 text-sm leading-6 muted">{post.excerpt}</p>}
          <p className="mt-4 text-xs muted">{post.author}{post.publishedAt ? ` · ${new Date(post.publishedAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}` : ""}</p>
        </Link>
      </article>)}</div> : <p className="border-t border-line py-6 text-sm muted">No stories have been published yet.</p>}
      <div className="mt-6 flex justify-end"><Link href="/news" className="button button-secondary">View all news<ArrowRight size={16} /></Link></div>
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

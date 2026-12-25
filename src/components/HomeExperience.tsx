"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { LivingCollectionHero } from "@/components/LivingCollectionHero";
import { NewsCover } from "@/components/NewsCover";
import { ReadingRoom } from "@/components/ReadingRoom";
import { formatNewsDate } from "@/lib/news";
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

  const leadStory = news[0];
  const sideStories = news.slice(1, 4);

  return <>
    <LivingCollectionHero products={heroBooks} cms={cms} />

    <section className="border-y border-line bg-[#f5efe3]">
      <div className="shell py-6 md:py-8"><ReadingRoom shelfOnly initialSort="newest" /></div>
    </section>

    <section className="shell py-14 md:py-20" aria-labelledby="home-news-heading">
      <div className="flex flex-col items-start gap-2.5 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <p className="eyebrow text-action">From MagentaPress</p>
          <h2 id="home-news-heading" className="type-section mt-2">News & stories</h2>
        </div>
        <Link
          href="/news"
          className="inline-flex min-h-10 shrink-0 items-center gap-1.5 text-[15px] font-medium text-action transition-colors hover:text-ink"
        >
          <span>View all stories</span>
          <ArrowRight size={15} />
        </Link>
      </div>

      {leadStory ? (
        sideStories.length > 0 ? (
          <div className="mt-7 grid gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Lead editorial story */}
            <article className="group min-w-0 lg:col-span-6">
              <Link href={`/news/${leadStory.slug}`} className="block">
                <NewsCover
                  src={leadStory.coverImage}
                  alt={leadStory.title}
                  title={leadStory.title}
                  tag={leadStory.tags[0]}
                  aspect="aspect-[16/10]"
                  sizes="(max-width: 1024px) 100vw, 48vw"
                />
                <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  {leadStory.tags.slice(0, 2).map(tag => (
                    <span key={tag} className="eyebrow text-action">{tag}</span>
                  ))}
                  {leadStory.publishedAt && (
                    <span className="text-[13px] muted">
                      {leadStory.tags.length > 0 ? "· " : ""}
                      {formatNewsDate(leadStory.publishedAt)}
                    </span>
                  )}
                </div>
                <h3 className="type-book-title mt-2 transition-colors group-hover:text-action">
                  {leadStory.title}
                </h3>
                {leadStory.excerpt && (
                  <p className="mt-2.5 line-clamp-2 type-body muted">{leadStory.excerpt}</p>
                )}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[14px] muted">
                  <span>{leadStory.author || "MagentaPress"}</span>
                  <span className="inline-flex items-center gap-1.5 text-[15px] font-medium text-action">
                    Read story
                    <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            </article>

            {/* Stacked compact editorial rows */}
            <div className="flex flex-col divide-y divide-line border-t border-line lg:col-span-6 lg:border-t-0">
              {sideStories.map(post => (
                <article key={post.id} className="group py-5 first:pt-5 lg:first:pt-0">
                  <Link
                    href={`/news/${post.slug}`}
                    className="grid grid-cols-[100px_1fr] items-start gap-4 sm:grid-cols-[164px_1fr] sm:gap-5"
                  >
                    <NewsCover
                      src={post.coverImage}
                      alt={post.title}
                      title={post.title}
                      tag={post.tags[0]}
                      aspect="aspect-[4/3]"
                      sizes="(max-width: 640px) 100px, 164px"
                    />
                    <div className="flex min-w-0 flex-col">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        {post.tags.slice(0, 1).map(tag => (
                          <span key={tag} className="eyebrow text-action">{tag}</span>
                        ))}
                        {post.publishedAt && (
                          <span className="text-[12px] muted">
                            {post.tags.length > 0 ? "· " : ""}
                            {formatNewsDate(post.publishedAt)}
                          </span>
                        )}
                      </div>
                      <h3 className="editorial-title mt-1.5 line-clamp-2 text-[1.25rem] leading-snug transition-colors group-hover:text-action sm:text-[1.35rem]">
                        {post.title}
                      </h3>
                      {post.excerpt && (
                        <p className="mt-1.5 hidden line-clamp-2 text-[15px] leading-6 muted sm:block">
                          {post.excerpt}
                        </p>
                      )}
                      <div className="mt-2.5 flex items-center justify-between gap-2 text-[13px] muted">
                        <span className="truncate">{post.author || "MagentaPress"}</span>
                        <ArrowUpRight
                          size={15}
                          className="shrink-0 text-action transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </div>
                    </div>
                  </Link>
                </article>
              ))}
            </div>
          </div>
        ) : (
          <article className="group mt-7 grid items-center gap-6 md:grid-cols-12 md:gap-10">
            <Link href={`/news/${leadStory.slug}`} className="block md:col-span-6">
              <NewsCover
                src={leadStory.coverImage}
                alt={leadStory.title}
                title={leadStory.title}
                tag={leadStory.tags[0]}
                aspect="aspect-[16/10]"
                sizes="(max-width: 768px) 100vw, 48vw"
              />
            </Link>
            <div className="min-w-0 md:col-span-6">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                {leadStory.tags.slice(0, 2).map(tag => (
                  <span key={tag} className="eyebrow text-action">{tag}</span>
                ))}
                {leadStory.publishedAt && (
                  <span className="text-[13px] muted">{formatNewsDate(leadStory.publishedAt)}</span>
                )}
              </div>
              <Link href={`/news/${leadStory.slug}`} className="mt-2.5 block">
                <h3 className="type-book-title transition-colors group-hover:text-action">
                  {leadStory.title}
                </h3>
                {leadStory.excerpt && (
                  <p className="mt-3 line-clamp-3 type-body muted">{leadStory.excerpt}</p>
                )}
              </Link>
              <Link
                href={`/news/${leadStory.slug}`}
                className="mt-5 inline-flex items-center gap-1.5 text-[15px] font-medium text-action hover:text-ink"
              >
                <span>Read story</span>
                <ArrowRight size={15} />
              </Link>
            </div>
          </article>
        )
      ) : (
        <p className="py-10 type-body muted">No stories have been published yet.</p>
      )}
    </section>

    <section className="border-y border-line bg-surface">
      <div className="shell py-14 text-center md:py-20">
        <p className="eyebrow text-action">About Sri M</p>
        <blockquote className="type-quote mx-auto mt-4 max-w-3xl">“Spiritual evolution is not diverse from regular living.”</blockquote>
        <p className="type-body mx-auto mt-5 max-w-lg muted">Spiritual guide, social reformer and educationist, Sri M’s transformational journey — from a young boy to a living yogi — is a fascinating story of discipline, inquiry and service.</p>
        <Link href="/page/about" className="button button-secondary mt-7">Read his story<ArrowRight size={16} /></Link>
      </div>
    </section>
  </>;
}

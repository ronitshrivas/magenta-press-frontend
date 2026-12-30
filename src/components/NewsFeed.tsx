"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Heart, MessageCircle, Search, X } from "lucide-react";
import { NewsCover } from "@/components/NewsCover";
import { collectTags, estimateReadTime, formatNewsDate } from "@/lib/news";
import type { NewsPostSummary } from "@/types";

export function NewsFeed({
  items,
  unavailable = false,
  page = 1,
  totalPages = 1,
  totalItems,
}: {
  items: NewsPostSummary[];
  unavailable?: boolean;
  page?: number;
  totalPages?: number;
  totalItems?: number;
}) {
  const [selectedTag, setSelectedTag] = useState<string>("All");
  const [query, setQuery] = useState<string>("");

  const tags = useMemo(() => collectTags(items), [items]);
  const normalizedQuery = query.trim().toLowerCase();

  const filtered = useMemo(() => {
    return items.filter(post => {
      const matchesTag = selectedTag === "All" || post.tags.some(t => t.trim() === selectedTag);
      if (!matchesTag) return false;
      if (!normalizedQuery) return true;
      const haystack = `${post.title} ${post.excerpt} ${post.author} ${post.tags.join(" ")}`.toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [items, selectedTag, normalizedQuery]);

  const isFiltered = selectedTag !== "All" || normalizedQuery.length > 0;
  const showFeatured = page === 1 && !isFiltered && filtered.length >= 1;
  const featured = showFeatured ? filtered[0] : null;
  const gridItems = showFeatured ? filtered.slice(1) : filtered;
  const count = totalItems ?? items.length;

  const clearFilters = () => {
    setSelectedTag("All");
    setQuery("");
  };

  return (
    <main className="shell pb-16 pt-8 md:pb-24 md:pt-12">
      {/* Compact Editorial Masthead */}
      <header className="border-b border-line pb-6 md:pb-7">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl">
            <p className="eyebrow text-action">From MagentaPress</p>
            <h1 className="type-page-title mt-2.5">News & stories</h1>
            <p className="type-body mt-2.5 muted">
              Dispatches, new releases, events, and essays from the press.
            </p>
          </div>

          {items.length > 0 && (
            <div className="flex flex-col gap-2 md:items-end">
              <label className="relative flex w-full items-center border-b border-line transition-colors focus-within:border-action md:w-64">
                <Search size={15} className="shrink-0 text-muted" aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={event => setQuery(event.target.value)}
                  placeholder="Search stories…"
                  aria-label="Search news and stories"
                  className="h-10 min-w-0 flex-1 bg-transparent px-2.5 text-sm text-ink placeholder:text-muted focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Clear search"
                    className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-surface hover:text-ink"
                  >
                    <X size={13} />
                  </button>
                )}
              </label>
              <p className="text-[11px] tracking-wide muted">
                {isFiltered
                  ? `${filtered.length} matching ${filtered.length === 1 ? "story" : "stories"}`
                  : `${count} published ${count === 1 ? "story" : "stories"}`}
              </p>
            </div>
          )}
        </div>

        {tags.length > 0 && (
          <nav
            aria-label="Filter stories by topic"
            className="-mb-1 mt-6 flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {["All", ...tags].map(tag => {
              const active = selectedTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(tag)}
                  aria-pressed={active}
                  className={`inline-flex h-8 shrink-0 items-center rounded-full border px-3.5 text-xs font-medium transition-colors ${active
                    ? "border-ink bg-ink text-paper"
                    : "border-line bg-transparent text-muted hover:border-ink/40 hover:text-ink"
                    }`}
                >
                  {tag}
                </button>
              );
            })}
          </nav>
        )}
      </header>

      {/* Content states */}
      {items.length === 0 ? (
        <div className="mx-auto max-w-lg py-16 text-center md:py-24">
          <p className="eyebrow text-action">The journal</p>
          <h2 className="type-section mt-3">
            {unavailable ? "News is temporarily unavailable." : "No stories published yet."}
          </h2>
          <p className="mt-3 text-sm leading-6 muted">
            {unavailable
              ? "Please check back in a little while."
              : "Check back soon for dispatches, events, and essays from MagentaPress."}
          </p>
          <Link href="/shop/books" className="button button-secondary mt-7">
            Browse the collection
            <ArrowRight size={15} />
          </Link>
        </div>
      ) : filtered.length === 0 ? (
        <div className="mx-auto max-w-md py-16 text-center md:py-20">
          <h2 className="editorial-title text-2xl">No stories match your filter.</h2>
          <p className="mt-2.5 text-sm muted">Try a different keyword or view all published stories.</p>
          <button type="button" onClick={clearFilters} className="button button-secondary mt-6">
            Clear filters
          </button>
        </div>
      ) : (
        <>
          {/* Featured Lead Story — side-by-side modern split */}
          {featured && (
            <section aria-label="Featured story" className="border-b border-line py-8 md:py-11">
              <article className="group grid items-center gap-6 md:gap-10 lg:grid-cols-12">
                <Link href={`/news/${featured.slug}`} className="block lg:col-span-7">
                  <NewsCover
                    src={featured.coverImage}
                    alt={featured.title}
                    title={featured.title}
                    tag={featured.tags[0]}
                    aspect="aspect-[16/10]"
                    sizes="(max-width: 1024px) 100vw, 58vw"
                    priority
                  />
                </Link>

                <div className="flex flex-col lg:col-span-5">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span className="inline-flex items-center gap-1.5 eyebrow text-action">
                      <span className="h-1.5 w-1.5 rounded-full bg-action" aria-hidden="true" />
                      Latest
                    </span>
                    {featured.tags.slice(0, 2).map(tag => (
                      <span key={tag} className="eyebrow muted">
                        {tag}
                      </span>
                    ))}
                  </div>

                  <Link href={`/news/${featured.slug}`} className="mt-3 block">
                    <h2 className="type-book-title transition-colors group-hover:text-action">
                      {featured.title}
                    </h2>
                    {featured.excerpt && (
                      <p className="type-body mt-3.5 line-clamp-3 muted">
                        {featured.excerpt}
                      </p>
                    )}
                  </Link>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4">
                    <p className="text-[14px] muted">
                      <span className="font-medium text-ink">{featured.author || "MagentaPress"}</span>
                      {featured.publishedAt ? ` · ${formatNewsDate(featured.publishedAt)}` : ""}
                      {featured.excerpt ? ` · ${estimateReadTime(featured.excerpt)}` : ""}
                    </p>
                    <Link
                      href={`/news/${featured.slug}`}
                      className="inline-flex items-center gap-1.5 text-[15px] font-medium text-action transition-colors hover:text-ink"
                    >
                      <span>Read story</span>
                      <ArrowRight size={14} className="transition-transform duration-200 group-hover:translate-x-0.5" />
                    </Link>
                  </div>
                </div>
              </article>
            </section>
          )}

          {/* Editorial 3-column grid for remaining stories */}
          {gridItems.length > 0 && (
            <section
              aria-label={featured ? "More stories" : "Stories"}
              className={featured ? "pt-8 md:pt-11" : "pt-8"}
            >
              <div className="grid gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                {gridItems.map(post => (
                  <article key={post.id} className="group flex min-w-0 flex-col">
                    <Link href={`/news/${post.slug}`} className="flex h-full flex-col">
                      <NewsCover
                        src={post.coverImage}
                        alt={post.title}
                        title={post.title}
                        tag={post.tags[0]}
                        aspect="aspect-[16/10]"
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      />

                      <div className="mb-4 flex-1">
                        <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                          {post.tags.slice(0, 2).map(tag => (
                            <span key={tag} className="eyebrow text-action">
                              {tag}
                            </span>
                          ))}
                          {post.publishedAt && (
                            <span className="text-[12px] muted">
                              {post.tags.length > 0 ? "· " : ""}
                              {formatNewsDate(post.publishedAt)}
                            </span>
                          )}
                        </div>

                        <h3 className="editorial-title mt-2 text-[1.45rem] leading-[1.2] tracking-[-0.015em] transition-colors group-hover:text-action">
                          {post.title}
                        </h3>

                        {post.excerpt && (
                          <p className="mt-2 line-clamp-2 text-[15px] leading-6 muted">
                            {post.excerpt}
                          </p>
                        )}
                      </div>

                      <div className="mt-auto flex items-center justify-between gap-2 border-t border-line/80 pt-3.5 text-xs muted">
                        <span className="truncate">{post.author || "MagentaPress"}</span>
                        <span className="flex shrink-0 items-center gap-3">
                          {(post.likeCount ?? 0) > 0 && (
                            <span className="inline-flex items-center gap-1" aria-label={`${post.likeCount} likes`}>
                              <Heart size={12} aria-hidden="true" />
                              {post.likeCount}
                            </span>
                          )}
                          {(post.commentCount ?? 0) > 0 && (
                            <span className="inline-flex items-center gap-1" aria-label={`${post.commentCount} comments`}>
                              <MessageCircle size={12} aria-hidden="true" />
                              {post.commentCount}
                            </span>
                          )}
                          <ArrowUpRight
                            size={15}
                            className="shrink-0 text-action transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </span>
                      </div>
                    </Link>
                  </article>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {/* Minimal pagination */}
      {totalPages > 1 && (
        <nav
          aria-label="News pagination"
          className="mt-14 flex items-center justify-between border-t border-line pt-6 text-sm"
        >
          <div>
            {page > 1 ? (
              <Link
                href={page - 1 === 1 ? "/news" : `/news?page=${page - 1}`}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-line px-4 text-xs font-medium transition-colors hover:border-ink hover:bg-surface"
              >
                <ArrowLeft size={14} />
                <span>Previous</span>
              </Link>
            ) : (
              <span className="inline-flex h-10 items-center gap-2 rounded-full border border-line/60 px-4 text-xs muted opacity-50">
                <ArrowLeft size={14} />
                <span>Previous</span>
              </span>
            )}
          </div>

          <span className="text-xs tracking-wide muted">
            Page {page} of {totalPages}
          </span>

          <div>
            {page < totalPages ? (
              <Link
                href={`/news?page=${page + 1}`}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-line px-4 text-xs font-medium transition-colors hover:border-ink hover:bg-surface"
              >
                <span>Next</span>
                <ArrowRight size={14} />
              </Link>
            ) : (
              <span className="inline-flex h-10 items-center gap-2 rounded-full border border-line/60 px-4 text-xs muted opacity-50">
                <span>Next</span>
                <ArrowRight size={14} />
              </span>
            )}
          </div>
        </nav>
      )}
    </main>
  );
}

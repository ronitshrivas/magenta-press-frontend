import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight, Clock } from "lucide-react";
import { NewsCover } from "@/components/NewsCover";
import { NewsEngagement } from "@/components/NewsEngagement";
import { NewsShareButton } from "@/components/NewsShareButton";
import { imageUrl } from "@/lib/image-url";
import { estimateReadTime, formatNewsDate, splitParagraphs } from "@/lib/news";
import {
  DEFAULT_OG_IMAGE,
  DEFAULT_SEO_KEYWORDS,
  SITE_NAME,
  absoluteUrl,
  mergeKeywords,
  safeJsonLd,
  truncateDescription,
} from "@/lib/seo";
import { getNewsPost, getNewsPosts } from "@/lib/server/catalogue";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getNewsPost(slug);
  if (!post) return { title: "Story not found", robots: { index: false, follow: false } };

  const shareImage = absoluteUrl(post.coverImage || DEFAULT_OG_IMAGE);
  const canonicalPath = `/news/${post.slug}`;
  const description = truncateDescription(
    post.excerpt || post.body || `${post.title} — a story from MagentaPress.`
  );
  const keywords = mergeKeywords(
    [post.title, post.author, ...post.tags, "MagentaPress news", "MagentaPress blog"],
    DEFAULT_SEO_KEYWORDS
  );

  return {
    title: post.title,
    description,
    keywords,
    authors: post.author ? [{ name: post.author }] : undefined,
    alternates: { canonical: canonicalPath },
    openGraph: {
      type: "article",
      siteName: SITE_NAME,
      title: post.title,
      description,
      url: absoluteUrl(canonicalPath),
      publishedTime: post.publishedAt || post.createdAt || undefined,
      modifiedTime: post.updatedAt || undefined,
      authors: post.author ? [post.author] : undefined,
      tags: post.tags.length ? post.tags : undefined,
      images: [{ url: shareImage, alt: post.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description,
      images: [shareImage],
    },
  };
}

export default async function NewsArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [post, recentResult] = await Promise.all([
    getNewsPost(slug),
    getNewsPosts(1, 4).catch(() => null),
  ]);
  if (!post) notFound();

  const paragraphs = splitParagraphs(post.body);
  const readTime = estimateReadTime(`${post.excerpt || ""} ${post.body || ""}`);
  const related = (recentResult?.items ?? []).filter(item => item.slug !== post.slug).slice(0, 3);
  const shareImageSrc = post.coverImage ? imageUrl(post.coverImage) : DEFAULT_OG_IMAGE;
  const articleUrl = absoluteUrl(`/news/${post.slug}`);

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "NewsArticle",
      headline: post.title,
      description: truncateDescription(post.excerpt || post.body, 200) || undefined,
      image: [absoluteUrl(post.coverImage || DEFAULT_OG_IMAGE)],
      datePublished: post.publishedAt || post.createdAt || undefined,
      dateModified: post.updatedAt || post.publishedAt || undefined,
      author: { "@type": "Person", name: post.author || SITE_NAME },
      publisher: {
        "@type": "Organization",
        name: SITE_NAME,
        logo: { "@type": "ImageObject", url: absoluteUrl("/assets/logos/magentapress-logo.png") },
      },
      mainEntityOfPage: articleUrl,
      keywords: post.tags.length ? post.tags.join(", ") : undefined,
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
        { "@type": "ListItem", position: 2, name: "News", item: absoluteUrl("/news") },
        { "@type": "ListItem", position: 3, name: post.title, item: articleUrl },
      ],
    },
  ];

  return (
    <main className="shell pb-16 pt-8 md:pb-24 md:pt-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(structuredData) }}
      />

      {/* Top breadcrumb & quick share */}
      <div className="mx-auto flex max-w-[960px] items-center justify-between gap-4 border-b border-line pb-5">
        <Link
          href="/news"
          className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-muted transition-colors hover:text-action"
        >
          <ArrowLeft size={14} />
          <span>All stories</span>
        </Link>
        <NewsShareButton
          title={post.title}
          text={truncateDescription(post.excerpt || post.body, 140)}
          image={shareImageSrc}
          variant="subtle"
        />
      </div>

      <article className="mt-9 md:mt-12">
        {/* Centered Editorial Header */}
        <header className="mx-auto max-w-[740px] text-center">
          {post.tags.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              {post.tags.map(tag => (
                <span
                  key={tag}
                  className="inline-flex h-7 items-center rounded-full border border-line bg-surface/60 px-3 eyebrow text-action"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          <h1 className="type-page-title mt-5">
            {post.title}
          </h1>

          {post.excerpt && (
            <p className="type-body mx-auto mt-5 max-w-[60ch] muted sm:text-[1.125rem]">
              {post.excerpt}
            </p>
          )}

          <div className="mt-7 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-y border-line py-3.5 text-xs muted">
            <span className="font-medium text-ink">By {post.author || "MagentaPress"}</span>
            {post.publishedAt && (
              <>
                <span aria-hidden="true" className="text-line">·</span>
                <time dateTime={post.publishedAt}>{formatNewsDate(post.publishedAt, "long")}</time>
              </>
            )}
            <span aria-hidden="true" className="text-line">·</span>
            <span className="inline-flex items-center gap-1.5">
              <Clock size={12} aria-hidden="true" />
              {readTime}
            </span>
          </div>
        </header>

        {/* Hero Cover */}
        {post.coverImage && (
          <figure className="mx-auto mt-9 max-w-[960px] md:mt-11">
            <NewsCover
              src={post.coverImage}
              alt={post.title}
              title={post.title}
              aspect="aspect-[16/9]"
              sizes="(max-width: 1024px) 100vw, 960px"
              priority
            />
          </figure>
        )}

        {/* Reading Column */}
        <div className="mx-auto mt-10 max-w-[66ch] space-y-6 text-[17px] leading-[1.82] text-ink/90 md:mt-12 md:text-[18px]">
          {paragraphs.map((paragraph, index) => (
            <p
              key={index}
              className={
                index === 0 && paragraph.length > 80
                  ? "first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:font-editorial first-letter:text-5xl first-letter:leading-[0.82] first-letter:text-action"
                  : undefined
              }
            >
              {paragraph}
            </p>
          ))}
        </div>

        {/* Footer actions & community */}
        <footer className="mx-auto mt-12 max-w-[66ch] space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
            <div className="flex flex-wrap items-center gap-2">
              {post.tags.map(tag => (
                <span key={tag} className="eyebrow muted">
                  #{tag}
                </span>
              ))}
            </div>
            <NewsShareButton
              title={post.title}
              text={truncateDescription(post.excerpt || post.body, 140)}
              image={shareImageSrc}
            />
          </div>

          <NewsEngagement
            slug={post.slug}
            title={post.title}
            initialLikeCount={post.likeCount ?? 0}
            initialCommentCount={post.commentCount ?? 0}
          />
        </footer>
      </article>

      {/* Related Stories */}
      {related.length > 0 && (
        <section aria-label="More stories" className="mx-auto mt-16 max-w-[960px] border-t border-line pt-10 md:mt-20">
          <div className="mb-7 flex flex-col items-start gap-2.5 sm:flex-row sm:items-end sm:justify-between sm:gap-3">
            <div>
              <p className="eyebrow text-action">Keep reading</p>
              <h2 className="type-section mt-2">More from MagentaPress</h2>
            </div>
            <Link
              href="/news"
              className="inline-flex items-center gap-1.5 text-[15px] font-medium text-action transition-colors hover:text-ink"
            >
              <span>All stories</span>
              <ArrowRight size={14} />
            </Link>
          </div>

          <div className="grid gap-x-6 gap-y-8 sm:grid-cols-3">
            {related.map(item => (
              <article key={item.id} className="group flex min-w-0 flex-col">
                <Link href={`/news/${item.slug}`} className="flex h-full flex-col">
                  <NewsCover
                    src={item.coverImage}
                    alt={item.title}
                    title={item.title}
                    tag={item.tags[0]}
                    aspect="aspect-[16/10]"
                    sizes="(max-width: 640px) 100vw, 320px"
                  />
                  <div className="mb-3 flex-1">
                    {item.publishedAt && (
                      <p className="mt-3 text-[11px] muted">{formatNewsDate(item.publishedAt)}</p>
                    )}
                    <h3 className="editorial-title mt-1.5 text-lg leading-snug transition-colors group-hover:text-action">
                      {item.title}
                    </h3>
                  </div>
                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-line/80 pt-3 text-xs muted">
                    <span className="truncate">{item.author || "MagentaPress"}</span>
                    <ArrowUpRight
                      size={14}
                      className="shrink-0 text-action transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              </article>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

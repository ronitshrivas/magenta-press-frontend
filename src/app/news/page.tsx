import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { imageUrl } from "@/lib/image-url";
import { getNewsPosts } from "@/lib/server/catalogue";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "News", description: "Stories and updates from MagentaPress.", robots: { index: true, follow: true } };

export default async function NewsPage() {
  let items = [] as Awaited<ReturnType<typeof getNewsPosts>>["items"];
  let unavailable = false;
  try { items = (await getNewsPosts()).items; } catch { unavailable = true; }

  return <main className="shell section-space">
    <div className="mx-auto max-w-3xl">
      {items.length ? <div className="space-y-7">
        {items.map(post => <article key={post.id} className="overflow-hidden border border-line bg-paper p-5 sm:p-8">
          {post.coverImage && <Link href={`/news/${post.slug}`} className="relative mb-6 block aspect-[16/9] overflow-hidden bg-surface"><Image src={imageUrl(post.coverImage)} alt={post.title} fill sizes="(max-width: 820px) 100vw, 760px" className="object-cover" unoptimized={post.coverImage.startsWith("/uploads/")} /></Link>}
          <div className="flex flex-wrap gap-2">{post.tags.map(tag => <span key={tag} className="eyebrow text-[10px] muted">{tag}</span>)}</div>
          <Link href={`/news/${post.slug}`} className="group block"><h1 className="editorial-title mt-3 text-3xl sm:text-4xl group-hover:text-action">{post.title}</h1>{post.excerpt && <p className="mt-4 whitespace-pre-line text-sm leading-7 muted">{post.excerpt}</p>}</Link>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4"><p className="text-xs muted">{post.author}{post.publishedAt ? ` · ${new Date(post.publishedAt).toLocaleDateString("en-IN", { dateStyle: "long" })}` : ""}</p><Link href={`/news/${post.slug}`} className="inline-flex min-h-10 items-center text-sm text-action">Read story <span className="ml-2" aria-hidden="true">→</span></Link></div>
        </article>)}
      </div> : <div className="border border-line bg-paper p-6 sm:p-8"><h1 className="editorial-title text-3xl">{unavailable ? "News is temporarily unavailable." : "No stories published yet."}</h1><p className="mt-4 text-sm leading-7 muted">{unavailable ? "Please try again in a little while." : "Check back soon for stories from MagentaPress."}</p></div>}
    </div>
  </main>;
}

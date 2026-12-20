import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { NewsEngagementNotice } from "@/components/NewsEngagementNotice";
import { NewsShareButton } from "@/components/NewsShareButton";
import { imageUrl } from "@/lib/image-url";
import { getNewsPost } from "@/lib/server/catalogue";

export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = await getNewsPost(slug);
  return post ? { title: post.title, description: post.excerpt || undefined } : { title: "Story not found" };
}

export default async function NewsArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getNewsPost(slug);
  if (!post) notFound();
  return <main className="narrow-shell section-space">
    <Link href="/news" className="eyebrow text-action">← All stories</Link>
    <article className="mt-8">
      <div className="flex flex-wrap gap-2">{post.tags.map(tag => <span key={tag} className="eyebrow text-[10px] muted">{tag}</span>)}</div>
      <h1 className="editorial-title mt-4 text-5xl sm:text-6xl">{post.title}</h1>
      <p className="mt-5 text-sm muted">By {post.author}{post.publishedAt ? ` · ${new Date(post.publishedAt).toLocaleDateString("en-IN", { dateStyle: "long" })}` : ""}</p>
      {post.coverImage && <div className="relative mt-9 aspect-[16/9] bg-surface"><Image src={imageUrl(post.coverImage)} alt={post.title} fill priority sizes="(max-width: 860px) 100vw, 820px" className="object-cover" unoptimized={post.coverImage.startsWith("/uploads/")} /></div>}
      {post.excerpt && <p className="mt-8 border-l-2 border-action pl-5 text-lg leading-8">{post.excerpt}</p>}
      <div className="prose-content mt-8 whitespace-pre-line text-base leading-8">{post.body}</div>
      <div className="mt-8"><NewsShareButton title={post.title} /></div>
      <NewsEngagementNotice />
    </article>
  </main>;
}

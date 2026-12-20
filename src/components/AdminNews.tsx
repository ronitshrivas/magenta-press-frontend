"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { FilePlus2, Pencil, Save, Trash2, UploadCloud, X } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { BookLoader } from "@/components/BookLoader";
import { api } from "@/lib/api";
import { imageUrl } from "@/lib/image-url";
import type { NewsPost, NewsPostSummary, PagedResult, ProductStatus } from "@/types";

const blankPost = (): NewsPost => ({ id: "", slug: "", title: "", excerpt: "", body: "", coverImage: "", author: "MagentaPress", tags: [], status: "draft", publishedAt: null, createdAt: "", updatedAt: "" });

export function AdminNews() {
  const { capabilities, notify } = useStore();
  const [posts, setPosts] = useState<NewsPostSummary[]>([]);
  const [draft, setDraft] = useState<NewsPost | null>(null);
  const [tagsInput, setTagsInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await api.get<PagedResult<NewsPostSummary>>("admin/news?page=1&pageSize=100");
      setPosts(result.items);
    } catch (error) { notify(error instanceof Error ? error.message : "News could not be loaded", "error"); }
    finally { setLoading(false); }
  }, [notify]);
  useEffect(() => { void load(); }, [load]);
  const edit = async (post?: NewsPostSummary) => {
    if (!post) { setTagsInput(""); setDraft(blankPost()); return; }
    try {
      const value = await api.get<NewsPost>(`admin/news/${encodeURIComponent(post.id)}`);
      setTagsInput(value.tags.join(", "));
      setDraft(value);
    }
    catch (error) { notify(error instanceof Error ? error.message : "Story could not be loaded", "error"); }
  };
  const save = async () => {
    if (!draft || !draft.title.trim() || !draft.body.trim()) return;
    setBusy(true);
    try {
      const tags = [...new Set(tagsInput.split(",").map(tag => tag.trim()).filter(Boolean))];
      const payload = { title: draft.title.trim(), slug: draft.slug.trim() || null, excerpt: draft.excerpt.trim(), body: draft.body.trim(), coverImage: draft.coverImage.trim(), author: draft.author.trim(), tags, status: draft.status };
      if (draft.id) await api.put(`admin/news/${encodeURIComponent(draft.id)}`, payload);
      else await api.post("admin/news", payload);
      notify(draft.status === "published" ? "Story published" : "Draft saved");
      setDraft(null);
      await load();
    } catch (error) { notify(error instanceof Error ? error.message : "Story could not be saved", "error"); }
    finally { setBusy(false); }
  };
  const remove = async (post: NewsPostSummary) => {
    if (!window.confirm(`Delete “${post.title}”?`)) return;
    try { await api.delete(`admin/news/${encodeURIComponent(post.id)}`); setPosts(current => current.filter(item => item.id !== post.id)); notify("Story deleted"); }
    catch (error) { notify(error instanceof Error ? error.message : "Story could not be deleted", "error"); }
  };
  const upload = async (file?: File) => {
    if (!file || !draft) return;
    if (file.size > 5 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) { notify("Choose a JPEG, PNG, WebP, or GIF image smaller than 5 MB.", "error"); return; }
    setUploading(true);
    try {
      const result = await api.upload<{ url: string }>("admin/uploads", file);
      setDraft(current => current ? { ...current, coverImage: result.url } : current);
      notify("Story cover uploaded");
    } catch (error) { notify(error instanceof Error ? error.message : "Cover upload failed", "error"); }
    finally { setUploading(false); }
  };
  const canUpload = capabilities.includes("products");

  return <div className="space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="a-eyebrow">Editorial</p><h2 className="a-title mt-1 text-2xl">News & stories</h2><p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Write, save drafts, and publish stories to the News page.</p></div><button className="a-btn a-btn-primary" onClick={() => { setTagsInput(""); setDraft(blankPost()); }}><FilePlus2 size={15} />New story</button></div>
    <section className="a-card divide-y divide-slate-100 dark:divide-slate-800">
      {loading && <p className="flex items-center justify-center gap-3 px-5 py-8 text-sm text-slate-500"><BookLoader size="sm" label="Loading stories" />Loading stories…</p>}
      {!loading && !posts.length && <p className="px-5 py-10 text-center text-sm text-slate-500">No stories yet. Create your first draft.</p>}
      {posts.map(post => <article key={post.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
        <div className="min-w-0"><h3 className="truncate text-sm font-medium">{post.title}</h3><p className="mt-1 text-xs text-slate-500">/{post.slug} · <span className="capitalize">{post.status}</span>{post.publishedAt ? ` · ${new Date(post.publishedAt).toLocaleDateString()}` : ""}</p></div>
        <div className="flex gap-2"><button className="a-btn a-btn-outline" onClick={() => void edit(post)}><Pencil size={14} />Edit</button><button className="a-icon-btn" aria-label={`Delete ${post.title}`} onClick={() => void remove(post)}><Trash2 size={15} /></button></div>
      </article>)}
    </section>
    {draft && <div className="fixed inset-0 z-[90] grid place-items-center bg-slate-950/50 p-3 sm:p-6" role="presentation" onClick={event => { if (event.target === event.currentTarget && !busy && !uploading) setDraft(null); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="news-editor-title" className="flex max-h-[94dvh] w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
        <header className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800"><h3 id="news-editor-title" className="font-display text-base font-semibold">{draft.id ? "Edit story" : "New story"}</h3><button className="a-icon-btn" aria-label="Close editor" onClick={() => setDraft(null)}><X size={17} /></button></header>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          <div className="grid gap-4 sm:grid-cols-2"><label><span className="a-label">Title *</span><input className="a-input" value={draft.title} onChange={event => setDraft({ ...draft, title: event.target.value })} /></label><label><span className="a-label">Slug</span><input className="a-input" placeholder="Generated from title" value={draft.slug} onChange={event => setDraft({ ...draft, slug: event.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, "-") })} /></label><label><span className="a-label">Author</span><input className="a-input" value={draft.author} onChange={event => setDraft({ ...draft, author: event.target.value })} /></label><label><span className="a-label">Tags (comma separated)</span><input className="a-input" value={tagsInput} onChange={event => setTagsInput(event.target.value)} /></label></div>
          <label className="block"><span className="a-label">Excerpt</span><textarea className="a-input min-h-20" maxLength={1000} value={draft.excerpt} onChange={event => setDraft({ ...draft, excerpt: event.target.value })} /></label>
          <label className="block"><span className="a-label">Story</span><textarea className="a-input min-h-64" value={draft.body} onChange={event => setDraft({ ...draft, body: event.target.value })} /></label>
          <div><span className="a-label">Cover image</span><div className="mt-1 flex flex-wrap items-start gap-4">{draft.coverImage && <span className="relative h-24 w-36 shrink-0 bg-slate-100"><Image src={imageUrl(draft.coverImage)} alt="Story cover preview" fill sizes="144px" unoptimized className="object-cover" /></span>}<div className="min-w-0 flex-1"><input className="a-input font-mono text-xs" value={draft.coverImage} onChange={event => setDraft({ ...draft, coverImage: event.target.value })} placeholder="/uploads/story-cover.jpg or https://…" />{canUpload && <label className="a-btn a-btn-outline mt-2 w-fit cursor-pointer">{uploading ? <BookLoader size="sm" label="Uploading story cover" /> : <UploadCloud size={14} />}{uploading ? "Uploading…" : "Upload cover"}<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" disabled={uploading} onChange={event => void upload(event.target.files?.[0])} /></label>}{!canUpload && <p className="mt-2 text-xs text-slate-500">Your role can edit stories, but image uploads require the products permission. Paste an existing image path instead.</p>}</div></div></div>
          <label className="block max-w-xs"><span className="a-label">Publication status</span><select className="a-input" value={draft.status} onChange={event => setDraft({ ...draft, status: event.target.value as ProductStatus })}><option value="draft">Draft</option><option value="published">Published</option></select></label>
        </div>
        <footer className="flex justify-end gap-2 border-t border-slate-200 px-5 py-4 dark:border-slate-800"><button className="a-btn a-btn-outline" disabled={busy || uploading} onClick={() => setDraft(null)}>Cancel</button><button className="a-btn a-btn-rose" disabled={busy || uploading || !draft.title.trim() || !draft.body.trim()} onClick={() => void save()}>{busy ? <BookLoader size="sm" label="Saving story" /> : <Save size={15} />}{busy ? "Saving…" : draft.status === "published" ? "Publish story" : "Save draft"}</button></footer>
      </section>
    </div>}
  </div>;
}

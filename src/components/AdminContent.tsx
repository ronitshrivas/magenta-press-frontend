"use client";

import { useEffect, useState } from "react";
import { AdminEditor } from "@/components/AdminEditor";
import { Check, Pencil } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import type { ContentPage } from "@/types";

export function AdminContent({ initialPages }: { initialPages: ContentPage[] }) {
  const { cms, products, pageOverrides, enquiries, capabilities, saveCms, savePage, resolveEnquiry, refreshAdminEnquiries, notify } = useStore();
  const [editor,setEditor] = useState<"home" | "page" | null>(null);
  const [draftCms, setDraftCms] = useState(cms);
  const [pages, setPages] = useState(initialPages);
  const [slug, setSlug] = useState(initialPages[0]?.slug || "about");
  const blank = (value: string): ContentPage => ({ slug: value, title: "", content: "", shortDescription: "", sourceUrl: "" });
  const source = pageOverrides[slug] || pages.find(page => page.slug === slug) || blank(slug);
  const [pageDraft, setPageDraft] = useState(source);
  const choosePage = (next: string) => { setSlug(next); setPageDraft(pageOverrides[next] || pages.find(page => page.slug === next) || blank(next)); };
  const canSeeEnquiries = capabilities.includes("customers");
  useEffect(() => { if (canSeeEnquiries) void refreshAdminEnquiries().catch(() => undefined); }, [canSeeEnquiries, refreshAdminEnquiries]);
  const persistPage = async () => {
    await savePage(pageDraft);
    setPages(current => current.some(page => page.slug === pageDraft.slug) ? current : [...current, pageDraft]);
  };
  return (
    <div className="space-y-5">
      <div>
        <p className="a-eyebrow">Content management</p>
        <h2 className="a-title mt-1 text-2xl">Homepage & pages</h2>
      </div>

      <section className="a-card">
        <div className="editor-list-row">
          <div><strong>Homepage</strong><small>Hero text and featured books</small></div>
          <button className="a-btn a-btn-outline" onClick={() => {setDraftCms(cms);setEditor("home");}}><Pencil size={15} />Edit homepage</button>
        </div>
        {pages.map(page => <div className="editor-list-row" key={page.slug}>
          <div><strong>{pageOverrides[page.slug]?.title || page.title}</strong><small>/page/{page.slug}</small></div>
          <button className="a-btn a-btn-outline" onClick={() => {choosePage(page.slug);setEditor("page");}} aria-label={"Edit " + page.title}><Pencil size={15} />Edit</button>
        </div>)}
      </section>
      {editor === "home" && <AdminEditor size="medium" title="Edit homepage" submit="Save homepage" onClose={() => setEditor(null)}
        onSave={async () => {await saveCms(draftCms);setEditor(null);}}>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="sm:col-span-2"><span className="a-label">Announcement</span><input className="a-input" value={draftCms.announcement} onChange={event => setDraftCms({ ...draftCms, announcement: event.target.value })} /></label>
          <label><span className="a-label">Hero eyebrow</span><input className="a-input" value={draftCms.heroEyebrow} onChange={event => setDraftCms({ ...draftCms, heroEyebrow: event.target.value })} /></label>
          <label><span className="a-label">Hero title</span><input className="a-input" value={draftCms.heroTitle} onChange={event => setDraftCms({ ...draftCms, heroTitle: event.target.value })} /></label>
          <label className="sm:col-span-2"><span className="a-label">Hero body</span><textarea className="a-input min-h-24" value={draftCms.heroBody} onChange={event => setDraftCms({ ...draftCms, heroBody: event.target.value })} /></label>
        </div>
        <fieldset className="mt-4">
          <legend className="a-label">Featured titles (up to eight)</legend>
          <div className="grid max-h-64 gap-0.5 overflow-auto rounded-md border border-slate-200 p-2 dark:border-slate-700 sm:grid-cols-2">
            {products.map(product => (
              <label key={product.id} className="flex min-h-9 cursor-pointer items-center gap-2.5 rounded px-2 text-xs text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/60">
                <input
                  type="checkbox"
                  checked={draftCms.featuredProductIds.includes(product.id)}
                  disabled={!draftCms.featuredProductIds.includes(product.id) && draftCms.featuredProductIds.length >= 8}
                  onChange={() => setDraftCms({ ...draftCms, featuredProductIds: draftCms.featuredProductIds.includes(product.id) ? draftCms.featuredProductIds.filter(id => id !== product.id) : [...draftCms.featuredProductIds, product.id] })}
                />
                {product.title}
              </label>
            ))}
          </div>
        </fieldset>

      </AdminEditor>}
      {editor === "page" && <AdminEditor size="medium" title="Edit page" submit="Save page" onClose={() => setEditor(null)}
        onSave={async () => {
          if (!pageDraft.title.trim()) throw new Error("Enter a page title.");
          await persistPage();
          setEditor(null);
        }}>
        <div className="editor-stack">
          <label><span className="a-label">Title</span><input className="a-input" value={pageDraft.title} onChange={event => setPageDraft({ ...pageDraft, title: event.target.value })} /></label>
          <label><span className="a-label">Short description</span><textarea className="a-input min-h-20" value={pageDraft.shortDescription} onChange={event => setPageDraft({ ...pageDraft, shortDescription: event.target.value })} /></label>
          <label><span className="a-label">Content</span><textarea className="a-input min-h-56" value={pageDraft.content} onChange={event => setPageDraft({ ...pageDraft, content: event.target.value })} /></label>
        </div>

      </AdminEditor>}
      <section className="a-card">
        <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">Enquiries</h3>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {canSeeEnquiries && enquiries.map(enquiry => (
            <article key={enquiry.id} className="px-5 py-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[13px] font-medium text-slate-900 dark:text-slate-100">{enquiry.topic} · {enquiry.name}</p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{enquiry.email}{enquiry.phone && ` · ${enquiry.phone}`}</p>
                </div>
                <button className="a-btn a-btn-outline" disabled={enquiry.status === "resolved"} onClick={() => void resolveEnquiry(enquiry.id).catch(error => notify(error instanceof Error ? error.message : "Could not resolve the enquiry", "error"))}>
                  <Check size={14} />{enquiry.status === "resolved" ? "Resolved" : "Mark resolved"}
                </button>
              </div>
              <p className="mt-2.5 whitespace-pre-wrap text-[13px] text-slate-600 dark:text-slate-300">{enquiry.message}</p>
            </article>
          ))}
          {canSeeEnquiries && !enquiries.length && <p className="px-5 py-10 text-center text-xs text-slate-500 dark:text-slate-400">No enquiries yet. Storefront submissions appear here in real time.</p>}
          {!canSeeEnquiries && <p className="px-5 py-10 text-center text-xs text-slate-500 dark:text-slate-400">Enquiries require the customers capability.</p>}
        </div>
      </section>
    </div>
  );
}

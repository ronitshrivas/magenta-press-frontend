"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { BookLoader } from "@/components/BookLoader";
import { api } from "@/lib/api";
import { formatMoney, searchProducts, toSummary } from "@/lib/commerce";
import { imageUrl } from "@/lib/image-url";
import type { Availability, PagedResult, Product, ProductStatus, ProductSummary, ProductType } from "@/types";

export function AdminProducts() {
  const { products, categories, capabilities, saveProduct, deleteProduct, notify } = useStore();
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Product>();
  const [deletedIds, setDeletedIds] = useState<string[]>([]);
  const [fullProducts, setFullProducts] = useState<Map<string, Product>>(new Map());
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!capabilities.includes("products")) { setLoading(false); return; }
    setLoading(true);
    try {
      const collected: Product[] = [];
      let page = 1;
      for (;;) {
        const result = await api.get<PagedResult<Product>>(`admin/products?page=${page}&pageSize=100`);
        collected.push(...result.items);
        if (!result.hasNext || page >= 10) break;
        page += 1;
      }
      setFullProducts(new Map(collected.map(product => [product.id, product])));
    } catch (error) {
      notify(error instanceof Error ? error.message : "Products could not be loaded", "error");
    } finally {
      setLoading(false);
    }
  }, [capabilities, notify]);

  useEffect(() => { void load(); }, [load]);

  const listing = useMemo(() => {
    const merged = new Map<string, ProductSummary>();
    for (const product of fullProducts.values()) if (!deletedIds.includes(product.id)) merged.set(product.id, toSummary(product));
    for (const product of products) if (!deletedIds.includes(product.id) && !merged.has(product.id)) merged.set(product.id, product);
    return [...merged.values()];
  }, [fullProducts, products, deletedIds]);
  const visible = searchProducts(listing, query);

  const edit = async (id?: string) => {
    if (!id) { setEditing(blankProduct(categories[0]?.slug || "books")); return; }
    const cached = fullProducts.get(id);
    if (cached) { setEditing(cached); return; }
    try {
      const full = await api.get<Product>(`admin/products/${encodeURIComponent(id)}`);
      setFullProducts(current => new Map(current).set(id, full));
      setEditing(full);
    } catch (error) {
      notify(error instanceof Error ? error.message : "The full product record could not be loaded.", "error");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="a-eyebrow">Catalogue management</p>
          <h2 className="a-title mt-1 text-2xl">Products</h2>
        </div>
        <button className="a-btn a-btn-primary shrink-0" onClick={() => void edit()}><Plus size={15} />New product</button>
      </div>

      {/* Filter bar */}
      <div className="a-card flex items-center gap-3 p-3">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            className="a-input pl-8"
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder="Find by title, author or ID"
          />
        </div>
        <span className="hidden items-center gap-2 whitespace-nowrap text-xs text-slate-500 dark:text-slate-400 sm:inline-flex">{loading ? <><BookLoader size="sm" label="Loading products" />Loading…</> : `${visible.length} records`}</span>
      </div>

      <div className="a-card overflow-x-auto">
        <table className="admin-table">
          <thead>
            <tr><th className="px-4">Product</th><th>Language</th><th className="text-right">Price</th><th>Availability</th><th>Status</th><th>Inventory</th><th className="px-4 text-right"><span className="sr-only">Actions</span></th></tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={7} className="py-10"><div className="flex items-center justify-center gap-3 text-xs text-slate-500"><BookLoader size="sm" label="Loading products" />Loading products…</div></td></tr>}
            {visible.map(product => (
              <tr key={product.id}>
                <td className="px-4">
                  <div className="flex min-w-64 items-center gap-3">
                    {product.image
                      ? <span className="relative h-14 w-11 shrink-0 rounded border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800"><Image src={imageUrl(product.image)} alt="" fill sizes="44px" unoptimized className="object-contain" /></span>
                      : <span className="flex h-14 w-11 shrink-0 items-center justify-center rounded border border-slate-200 bg-slate-50 font-mono text-[9px] text-slate-400 dark:border-slate-700 dark:bg-slate-800">No img</span>}
                    <span className="min-w-0">
                      <Linkish slug={product.slug} title={product.title || "Untitled product"} />
                      <span className="block font-mono text-[11px] text-slate-500 dark:text-slate-400">ID {product.id}</span>
                    </span>
                  </div>
                </td>
                <td>{product.language}</td>
                <td className="text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">{formatMoney(product.priceMinor)}</td>
                <td className="capitalize">{product.availability}</td>
                <td className="capitalize">
                  {(product.status ?? "published") === "published"
                    ? <span className="font-medium text-emerald-700 dark:text-emerald-400">Published</span>
                    : <span className="font-medium text-amber-700 dark:text-amber-400">Draft</span>}
                </td>
                <td className="font-mono tabular-nums">{product.trackInventory ? product.stock ?? 0 : <span className="font-sans text-slate-400 dark:text-slate-500">Not tracked</span>}</td>
                <td className="px-4">
                  <div className="flex justify-end gap-1">
                    <button className="a-icon-btn" onClick={() => void edit(product.id)} aria-label={`Edit ${product.title}`}><Pencil size={15} /></button>
                    <button className="a-icon-btn" onClick={() => { const full = fullProducts.get(product.id); if (window.confirm(`Unpublish ${product.title}? Existing orders keep their product snapshot.`)) { const run = async () => { await deleteProduct(full || { ...blankProduct(product.category), ...product } as Product); setDeletedIds(ids => [...ids, product.id]); }; void run().catch(error => notify(error instanceof Error ? error.message : "Delete failed", "error")); } }} aria-label={`Unpublish ${product.title}`}><Trash2 size={15} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!visible.length && !loading && <p className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">No products match your search.</p>}
      </div>

      <AnimatePresence>{editing && <ProductEditor product={editing} categories={categories.map(category => ({ id: category.slug, name: category.name }))} onClose={() => setEditing(undefined)} onSave={async product => { await saveProduct(product); setFullProducts(current => new Map(current).set(product.id, product)); setEditing(undefined); }} />}</AnimatePresence>
    </div>
  );
}
function Linkish({ slug, title }: { slug: string; title: string }) { return <a href={`/${slug}`} target="_blank" className="block max-w-sm truncate text-[13px] font-medium text-slate-900 hover:text-rose-800 dark:text-slate-100 dark:hover:text-rose-400">{title}</a>; }
function blankProduct(category: string): Product { return { id: crypto.randomUUID(), slug: "", title: "", shortDescription: "", description: "", author: "", publisher: "MagentaPress", isbn10: null, isbn13: null, edition: null, pages: null, binding: null, type: "physical_book", category, categoryPath: [category], collection: "", series: "", seriesCode: "", language: "English", currency: "INR", price: 0, priceMinor: 0, mrp: null, sku: "", productCode: "", availability: "available", stock: null, trackInventory: false, shippingNote: "Shipping is calculated at checkout.", sourceImages: [], image: "", images: [], editions: [], status: "published", featured: false, searchText: "", sourceUrl: "" }; }

async function optimizeCoverImage(file: File): Promise<File> {
  if (file.type === "image/gif" || file.size < 350_000) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1200 / bitmap.width, 1600 / bitmap.height);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) { bitmap.close(); return file; }
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/webp", 0.78));
    if (!blob || blob.size >= file.size) return file;
    const name = file.name.replace(/\.[^.]+$/, "") || "cover";
    return new File([blob], `${name}.webp`, { type: "image/webp", lastModified: file.lastModified });
  } catch {
    return file;
  }
}

function ProductEditor({ product: initial, categories, onClose, onSave }: { product: Product; categories: { id: string; name: string }[]; onClose: () => void; onSave: (product: Product) => Promise<void> }) {
  const [product, setProduct] = useState(initial);
  const [price, setPrice] = useState((initial.priceMinor / 100).toString());
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const backFileInput = useRef<HTMLInputElement>(null);
  const { notify } = useStore();
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);
  const set = <K extends keyof Product>(key: K, value: Product[K]) => setProduct(current => ({ ...current, [key]: value }));
  const validImage = !product.image || /^(https:\/\/|\/)[^\s]+$/.test(product.image) || product.image.startsWith("data:image/");
  const validBackImage = !product.backImage || /^(https:\/\/|\/)[^\s]+$/.test(product.backImage);
  const uploadImage = async (file?: File, side: "front" | "back" = "front") => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { notify("Choose an image smaller than 5 MB.", "error"); return; }
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) { notify("Choose a JPEG, PNG, WebP, or GIF image.", "error"); return; }
    setUploading(true);
    try {
      const optimized = await optimizeCoverImage(file);
      const uploaded = await api.upload<{ url: string }>("admin/uploads", optimized);
      if (!uploaded.url.startsWith("/uploads/")) throw new Error("The backend returned an invalid image path.");
      setProduct(current => side === "front" ? ({ ...current, image: uploaded.url, images: [uploaded.url] }) : ({ ...current, backImage: uploaded.url }));
      notify(`${side === "front" ? "Front cover" : "Back cover"} image uploaded`);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Image upload failed", "error");
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
      if (backFileInput.current) backFileInput.current.value = "";
    }
  };
  const save = async () => {
    const amount = Number(price);
    if (!product.title.trim() || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(product.slug) || !product.author.trim() || !Number.isFinite(amount) || amount < 0 || !product.image || !validImage || !validBackImage) { notify("Title, hyphenated slug, author, valid price, and valid image paths or URLs are required.", "error"); return; }
    setBusy(true);
    try { await onSave({ ...product, title: product.title.trim(), slug: product.slug.trim(), priceMinor: Math.round(amount * 100), price: amount, categoryPath: [product.category], searchText: [product.title, product.author, product.language, product.series, product.isbn10, product.isbn13, product.sku].filter(Boolean).join(" ").toLowerCase(), images: product.images.length ? product.images : [product.image] }); } catch (error) { notify(error instanceof Error ? error.message : "Save failed", "error"); } finally { setBusy(false); }
  };
  return (
    <>
      <motion.button className="fixed inset-0 z-40 bg-slate-950/50" onClick={onClose} aria-label="Close product editor" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-editor-title"
        className="fixed inset-x-4 top-[3dvh] z-50 mx-auto flex max-h-[94dvh] max-w-3xl flex-col overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900"
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 15 }}
      >
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <h3 id="product-editor-title" className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">{initial.title ? "Edit product" : "New product"}</h3>
          <button className="a-icon-btn" onClick={onClose} aria-label="Close product editor"><X size={18} /></button>
        </div>
        <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden px-6 py-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <AdminInput label="Title *" value={product.title} onChange={value => set("title", value)} />
            <AdminInput label="URL slug *" value={product.slug} onChange={value => set("slug", value.toLowerCase())} />
            <AdminInput label="Author *" value={product.author} onChange={value => set("author", value)} />
            <AdminInput label="Language" value={product.language} onChange={value => set("language", value)} />
            <AdminInput label="Price (INR) *" value={price} onChange={setPrice} type="number" />
            <AdminInput label="SKU / product code" value={product.sku} onChange={value => { set("sku", value); set("productCode", value); }} />
            <label className="min-w-0"><span className="a-label">Category</span><select className="a-input" value={product.category} onChange={event => set("category", event.target.value)}>{categories.map(category => <option value={category.id} key={category.id}>{category.name}</option>)}</select></label>
            <label className="min-w-0"><span className="a-label">Type</span><select className="a-input" value={product.type} onChange={event => set("type", event.target.value as ProductType)}>{["physical_book", "ebook", "audiobook", "dvd", "cd", "usb", "digital"].map(type => <option key={type}>{type}</option>)}</select></label>
            <label className="min-w-0"><span className="a-label">Availability</span><select className="a-input" value={product.availability} onChange={event => set("availability", event.target.value as Availability)}><option value="available">Available</option><option value="unavailable">Unavailable</option><option value="preorder">Pre-order</option></select></label>
            <label className="min-w-0"><span className="a-label">Publication</span><select className="a-input" value={product.status ?? "published"} onChange={event => set("status", event.target.value as ProductStatus)}><option value="draft">Draft</option><option value="published">Published</option></select></label>
            <AdminInput label="ISBN-13" value={product.isbn13 || ""} onChange={value => set("isbn13", value || null)} />
            <AdminInput label="Series" value={product.series} onChange={value => { set("series", value); set("collection", value); }} />
            <label className="min-w-0 sm:col-span-2"><span className="a-label">Short description</span><textarea className="a-input min-h-20" value={product.shortDescription} onChange={event => set("shortDescription", event.target.value)} /></label>
            <label className="min-w-0 sm:col-span-2"><span className="a-label">Full description</span><textarea className="a-input min-h-32" value={product.description} onChange={event => set("description", event.target.value)} /></label>
            <div className="min-w-0 rounded-md border border-slate-200 p-4 dark:border-slate-700 sm:col-span-2">
              <span className="a-label">Book cover images</span>
              <div className="flex flex-wrap items-center gap-5">
                {product.image && validImage && <span className="relative h-32 w-24 rounded border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800"><Image src={imageUrl(product.image)} alt="Product preview" fill unoptimized className="object-contain" /></span>}
                <div className="min-w-0 flex-1">
                  <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" onChange={event => void uploadImage(event.target.files?.[0])} />
                  <button type="button" className="a-btn a-btn-outline mb-3" disabled={uploading} onClick={() => fileInput.current?.click()}>{uploading && <BookLoader size="sm" label="Uploading front cover" />}{uploading ? "Optimizing and uploading…" : "Upload image"}</button>
                  <p className="mb-3 text-[11px] text-slate-500 dark:text-slate-400">JPEG, PNG, WebP, or GIF · maximum 5 MB. Large covers are resized and compressed before upload.</p>
                  <input
                    className="a-input font-mono text-xs"
                    value={product.image}
                    onChange={event => { set("image", event.target.value.trim()); set("images", event.target.value.trim() ? [event.target.value.trim()] : []); }}
                    placeholder="/uploads/image.jpg or https://…"
                  />
                  {!validImage && <p className="mt-1.5 text-[11px] text-rose-700 dark:text-rose-400">Enter an absolute https:// URL or a site path starting with /.</p>}
                  <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">Uploaded files are stored by the backend. You can also enter an existing image path or HTTPS URL.</p>
                </div>
              </div>
              <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-700">
                <span className="a-label">Back cover image</span>
                <div className="mt-2 flex flex-wrap items-center gap-5">
                  {product.backImage && <span className="relative h-32 w-24 rounded border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800"><Image src={imageUrl(product.backImage)} alt="Back cover preview" fill unoptimized className="object-contain" /></span>}
                  <div className="min-w-0 flex-1">
                    <input ref={backFileInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" onChange={event => void uploadImage(event.target.files?.[0], "back")} />
                    <button type="button" className="a-btn a-btn-outline mb-3" disabled={uploading} onClick={() => backFileInput.current?.click()}>{uploading && <BookLoader size="sm" label="Uploading back cover" />}{uploading ? "Uploading…" : product.backImage ? "Replace back cover" : "Upload back cover"}</button>
                    <input className="a-input font-mono text-xs" value={product.backImage ?? ""} onChange={event => set("backImage", event.target.value.trim())} placeholder="/uploads/back-cover.jpg or https://…" />
                    {!validBackImage && <p className="mt-1.5 text-[11px] text-rose-700 dark:text-rose-400">Enter an absolute https:// URL or a site path starting with /.</p>}
                    <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">Optional. Shown on the reverse of the book in the hero and product preview.</p>
                  </div>
                </div>
              </div>
            </div>
            <label className="flex min-h-9 items-center gap-2.5 text-[13px] text-slate-700 dark:text-slate-300"><input type="checkbox" checked={product.featured} onChange={event => set("featured", event.target.checked)} />Featured title</label>
            <label className="flex min-h-9 items-center gap-2.5 text-[13px] text-slate-700 dark:text-slate-300"><input type="checkbox" checked={product.trackInventory} onChange={event => { set("trackInventory", event.target.checked); if (event.target.checked && product.stock == null) set("stock", 0); }} />Track inventory</label>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap justify-end gap-2.5 border-t border-slate-200 px-6 py-4 dark:border-slate-800">
          <button className="a-btn a-btn-outline" onClick={onClose}>Cancel</button>
          <button className="a-btn a-btn-rose" disabled={busy || uploading} onClick={() => void save()}>{busy && <BookLoader size="sm" label="Saving product" />}{busy ? "Saving…" : "Save product"}</button>
        </div>
      </motion.div>
    </>
  );
}
function AdminInput({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (value: string) => void; type?: string }) { return <label className="min-w-0"><span className="a-label">{label}</span><input className="a-input" type={type} min={type === "number" ? 0 : undefined} step={type === "number" ? "0.01" : undefined} value={value} onChange={event => onChange(event.target.value)} /></label>; }

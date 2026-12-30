"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { AdminEditor } from "./AdminEditor";
import { TermAutocomplete, type TermOption } from "./TermAutocomplete";
import { Pencil, Plus, Search, Trash2, Upload, ImageIcon } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { BookLoader } from "@/components/BookLoader";
import { api } from "@/lib/api";
import { formatMoney, searchProducts, toSummary, usdMinor, withUsdPrice } from "@/lib/commerce";
import { imageUrl, coverUrl } from "@/lib/image-url";
import type { Availability, Language, PagedResult, Product, ProductStatus, ProductSummary, ProductType, SeriesDto } from "@/types";

export function AdminProducts() {
  const { catalogue: products, categories, capabilities, saveProduct, deleteProduct, notify } = useStore();
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Product>();
  const [deletedIds, setDeletedIds] = useState<string[]>([]);
  const [fullProducts, setFullProducts] = useState<Map<string, Product>>(new Map());
  const [languages, setLanguages] = useState<TermOption[]>([]);
  const [seriesList, setSeriesList] = useState<TermOption[]>([]);
  const [loading, setLoading] = useState(true);

  const loadTerms = useCallback(async () => {
    const [langRes, seriesRes] = await Promise.allSettled([
      api.get<Language[]>("admin/languages").catch(() => api.get<Language[]>("languages")),
      api.get<SeriesDto[]>("admin/series").catch(() => api.get<SeriesDto[]>("series")),
    ]);
    if (langRes.status === "fulfilled" && Array.isArray(langRes.value)) {
      setLanguages(langRes.value.map(item => ({ name: item.name, productCount: item.productCount })));
    }
    if (seriesRes.status === "fulfilled" && Array.isArray(seriesRes.value)) {
      setSeriesList(seriesRes.value.map(item => ({ name: item.name, code: item.code, productCount: item.productCount })));
    }
  }, []);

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

  useEffect(() => { void load(); void loadTerms(); }, [load, loadTerms]);

  const mergedLanguages = useMemo<TermOption[]>(() => {
    const byName = new Map<string, TermOption>();
    for (const item of languages) if (item.name?.trim()) byName.set(item.name.trim().toLowerCase(), item);
    for (const item of [...products, ...fullProducts.values()]) {
      const name = item.language?.trim();
      if (name && !byName.has(name.toLowerCase())) byName.set(name.toLowerCase(), { name });
    }
    return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [languages, products, fullProducts]);

  const mergedSeries = useMemo<TermOption[]>(() => {
    const byName = new Map<string, TermOption>();
    for (const item of seriesList) if (item.name?.trim()) byName.set(item.name.trim().toLowerCase(), item);
    for (const item of [...products, ...fullProducts.values()]) {
      const name = item.series?.trim();
      if (name && !byName.has(name.toLowerCase())) byName.set(name.toLowerCase(), { name });
    }
    return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [seriesList, products, fullProducts]);

  const createLanguage = async (name: string) => {
    try {
      const created = await api.post<Language>("admin/languages", { name, code: null });
      const nextName = created?.name || name;
      setLanguages(current => [...current.filter(item => item.name.toLowerCase() !== nextName.toLowerCase()), { name: nextName, productCount: created?.productCount ?? 0 }]);
      notify(`Language “${nextName}” added`);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not add language", "error");
    }
  };

  const createSeries = async (name: string, code?: string) => {
    try {
      const created = await api.post<SeriesDto>("admin/series", { name, code: code?.trim() || null });
      const nextName = created?.name || name;
      setSeriesList(current => [...current.filter(item => item.name.toLowerCase() !== nextName.toLowerCase()), { name: nextName, code: created?.code ?? code ?? null, productCount: created?.productCount ?? 0 }]);
      notify(`Series “${nextName}” added`);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not add series", "error");
    }
  };

  const listing = useMemo(() => {
    const merged = new Map<string, ProductSummary>();
    const published = new Map(products.map(book => [book.id, book]));
    for (const product of fullProducts.values()) {
      if (!deletedIds.includes(product.id)) merged.set(product.id, withUsdPrice(toSummary(product), published.get(product.id)));
    }
    for (const product of products) if (!deletedIds.includes(product.id) && !merged.has(product.id)) merged.set(product.id, product);
    return [...merged.values()];
  }, [fullProducts, products, deletedIds]);
  const visible = searchProducts(listing, query);

  const edit = async (id?: string) => {
    if (!id) { setEditing(blankProduct(categories[0]?.slug || "books")); return; }
    const published = products.find(book => book.id === id);
    const cached = fullProducts.get(id);
    if (cached) { setEditing(withUsdPrice(cached, published)); return; }
    try {
      const full = await api.get<Product>(`admin/products/${encodeURIComponent(id)}`);
      setFullProducts(current => new Map(current).set(id, full));
      setEditing(withUsdPrice(full, published));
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
        <button className="a-btn a-btn-primary shrink-0" onClick={() => void edit()}><Plus size={15} />Add book</button>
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
            <tr><th className="px-4">Product</th><th>Language</th><th className="text-right">INR / USD</th><th>Availability</th><th>Status</th><th>Inventory</th><th className="px-4 text-right"><span className="sr-only">Actions</span></th></tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={7} className="py-10"><div className="flex items-center justify-center gap-3 text-xs text-slate-500"><BookLoader size="sm" label="Loading products" />Loading products…</div></td></tr>}
            {visible.map(product => (
              <tr key={product.id}>
                <td className="px-4">
                  <div className="flex min-w-64 items-center gap-3">
                    {product.image
                      ? <span className="relative h-14 w-11 shrink-0 rounded border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800"><Image src={coverUrl(product)} alt="" fill sizes="44px" unoptimized className="object-contain" /></span>
                      : <span className="flex h-14 w-11 shrink-0 items-center justify-center rounded border border-slate-200 bg-slate-50 font-mono text-[9px] text-slate-400 dark:border-slate-700 dark:bg-slate-800">No img</span>}
                    <span className="min-w-0">
                      <Linkish slug={product.slug} title={product.title || "Untitled product"} />
                      <span className="block font-mono text-[11px] text-slate-500 dark:text-slate-400">ID {product.id}</span>
                    </span>
                  </div>
                </td>
                <td>{product.language}</td>
                <td className="text-right font-mono tabular-nums"><span className="block font-semibold text-slate-900 dark:text-slate-100">{formatMoney(product.priceMinor, product.currency)}</span><span className="block">{usdMinor(product) == null ? "USD unset" : formatMoney(usdMinor(product)!, "USD")}</span>{product.mrp != null && product.mrp * 100 > product.priceMinor && <span className="block text-[11px] text-slate-500 dark:text-slate-400">MRP {formatMoney(Math.round(product.mrp * 100), product.currency)}</span>}</td>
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

      {editing && (
        <ProductEditor
          product={editing}
          categories={categories.map(category => ({ id: category.slug, name: category.name }))}
          languageOptions={mergedLanguages}
          seriesOptions={mergedSeries}
          onCreateLanguage={createLanguage}
          onCreateSeries={createSeries}
          onClose={() => setEditing(undefined)}
          onSave={async product => {
            await saveProduct(product);
            setFullProducts(current => new Map(current).set(product.id, product));
            setEditing(undefined);
            void loadTerms();
          }}
        />
      )}
    </div>
  );
}
function Linkish({ slug, title }: { slug: string; title: string }) { return <a href={`/${slug}`} target="_blank" className="block max-w-sm truncate text-[13px] font-medium text-slate-900 hover:text-rose-800 dark:text-slate-100 dark:hover:text-rose-400">{title}</a>; }
function blankProduct(category: string): Product { return { id: crypto.randomUUID(), slug: "", title: "", shortDescription: "", description: "", author: "Sri M", publisher: "MagentaPress", isbn10: null, isbn13: null, edition: null, pages: null, binding: null, type: "physical_book", category, categoryPath: [category], collection: "", series: "", seriesCode: "", language: "English", currency: "INR", price: 0, priceMinor: 0, mrp: null, sku: "", productCode: "", availability: "available", stock: null, trackInventory: false, shippingNote: "Shipping is calculated at checkout.", sourceImages: [], image: "", images: [], editions: [], status: "draft", featured: false, searchText: "", sourceUrl: "" }; }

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

function ProductEditor({
  product: initial,
  categories,
  languageOptions,
  seriesOptions,
  onCreateLanguage,
  onCreateSeries,
  onClose,
  onSave,
}: {
  product: Product;
  categories: { id: string; name: string }[];
  languageOptions: TermOption[];
  seriesOptions: TermOption[];
  onCreateLanguage: (name: string) => Promise<void>;
  onCreateSeries: (name: string, code?: string) => Promise<void>;
  onClose: () => void;
  onSave: (product: Product) => Promise<void>;
}) {
  const [product, setProduct] = useState(initial);
  const cents = usdMinor(initial);
  const [priceUsd, setPriceUsd] = useState(cents == null ? "" : String(cents / 100));
  const [price, setPrice] = useState((initial.priceMinor / 100).toString());
  const [tab, setTab] = useState(0);
  const [notice, setNotice] = useState("");
  const [customSlug, setCustomSlug] = useState(Boolean(initial.slug));
  const slug = customSlug ? product.slug : [product.title, product.language].join("-").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const backFileInput = useRef<HTMLInputElement>(null);
  const set = <K extends keyof Product>(key: K, value: Product[K]) => setProduct(current => ({ ...current, [key]: value }));
  const validImage = !product.image || /^(https:\/\/|\/)[^\s]+$/.test(product.image);
  const validBackImage = !product.backImage || /^(https:\/\/|\/)[^\s]+$/.test(product.backImage);
  const uploadImage = async (file?: File, side: "front" | "back" = "front") => {
    if (!file) return;
    if (side === "front" && fileInput.current) fileInput.current.value = "";
    if (side === "back" && backFileInput.current) backFileInput.current.value = "";
    setNotice("");
    if (file.size > 5 * 1024 * 1024) { setNotice("Choose an image smaller than 5 MB."); return; }
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) { setNotice("Choose a JPEG, PNG, WebP, or GIF image."); return; }
    setUploading(true);
    try {
      const optimized = await optimizeCoverImage(file);
      const uploaded = await api.upload<{ url: string }>("admin/uploads", optimized);
      if (!uploaded.url.startsWith("/uploads/")) throw new Error("The backend returned an invalid image path.");
      setProduct(current => side === "front" ? ({ ...current, image: uploaded.url }) : ({ ...current, backImage: uploaded.url }));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Image upload failed");
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
      if (backFileInput.current) backFileInput.current.value = "";
    }
  };
  const save = async () => {
    setNotice("");
    const fail = (index: number, message: string): never => { setTab(index); throw new Error(message); };
    if (!product.title.trim() || !product.author.trim() || !product.language.trim()) fail(0,"Enter a book title, author and language.");
    if (product.pages != null && product.pages < 0) fail(0, "Enter a valid page count.");
    const amount = Number(price);
    const dollars = Number(priceUsd);
    const validPrice = (value: string) => /^(?:\d+\.?\d{0,2}|\.\d{1,2})$/.test(value) && Number.isSafeInteger(Math.round(Number(value) * 100));
    if (!validPrice(price) || !validPrice(priceUsd) || (product.mrp ?? 0) < 0) fail(1,"Enter INR and USD prices with up to two decimal places and a non-negative MRP.");
    if (product.trackInventory && (product.stock == null || !Number.isSafeInteger(product.stock) || product.stock < 0)) fail(1, "Enter the number of copies in stock.");
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) fail(2,"Enter a URL slug using lowercase letters, numbers and hyphens.");
    if (!product.image || !validImage || !validBackImage) fail(3,"Choose a front cover and check the image paths.");
    await onSave({
      ...product, title: product.title.trim(), author: product.author.trim(), language: product.language.trim(),
      currency: "INR", priceUsd: dollars, priceMinorUsd: Math.round(dollars * 100),
      backImage: product.backImage?.trim() || "/images/placeholder.jpg",
      slug, priceMinor: Math.round(amount * 100), price: amount, categoryPath: [product.category],
      searchText: [product.title,product.author,product.language,product.series,product.isbn10,product.isbn13,product.sku].filter(Boolean).join(" ").toLowerCase(),
      images: [product.image, ...(product.images ?? []).filter(image => image !== initial.image && image !== product.image)]
    });
  };
  return <AdminEditor title={initial.title ? "Edit book" : "Add book"} size="wide"
    tabs={["Book details","Pricing & stock","Descriptions","Covers"]} active={tab} onTab={setTab}
    onClose={onClose} submit="Save book" onSave={save} pending={uploading} notice={notice}>
    {tab === 0 && <div className="editor-grid">
        <div className="editor-full"><AdminInput label="Book title" value={product.title} onChange={value => set("title", value)} /></div>
        <AdminInput label="Author" value={product.author} onChange={value => set("author", value)} />
        <TermAutocomplete
          label="Language"
          value={product.language}
          options={languageOptions}
          placeholder="Start typing a language…"
          onChange={value => set("language", value)}
          onCreate={onCreateLanguage}
        />
        <label className="min-w-0"><span className="a-label">Category</span><select className="a-input" value={product.category} onChange={event => set("category", event.target.value)}>{!categories.some(c => c.id === product.category) && <option value={product.category}>{product.category === "books" ? "Books" : product.category || "Uncategorised"}</option>}{categories.map(category => <option value={category.id} key={category.id}>{category.name}</option>)}</select></label>
        <label className="min-w-0"><span className="a-label">Format</span><select className="a-input" value={product.type} onChange={event => set("type", event.target.value as ProductType)}>{["physical_book", "ebook", "audiobook", "dvd", "cd", "usb", "digital"].map(type => <option value={type} key={type}>{type === "physical_book" ? "Physical book" : type === "ebook" ? "Digital book" : type.toUpperCase()}</option>)}</select></label>
        <AdminInput label="ISBN-13" value={product.isbn13 || ""} onChange={value => set("isbn13", value || null)} />
        <TermAutocomplete
          label="Series"
          value={product.series}
          options={seriesOptions}
          placeholder="Start typing a series…"
          onChange={value => set("series", value)}
          onSelect={option => {
            if (option.code) set("seriesCode", option.code);
          }}
          onCreate={name => onCreateSeries(name, product.seriesCode)}
        />
        <label className="min-w-0"><span className="a-label">Publication</span><select className="a-input" value={product.status ?? "published"} onChange={event => set("status", event.target.value as ProductStatus)}><option value="draft">Draft</option><option value="published">Published</option></select></label>
        <label className="editor-option"><input type="checkbox" checked={product.featured} onChange={event => set("featured",event.target.checked)} />Feature on the homepage</label>
        <details className="editor-panel editor-full">
          <summary>Edition and publishing details</summary>
          <div className="editor-grid mt-4">
            <AdminInput label="Publisher" value={product.publisher} onChange={value => set("publisher", value)} />
        <AdminInput label="ISBN-10" value={product.isbn10 || ""} onChange={value => set("isbn10", value || null)} />
        <AdminInput label="Edition" value={product.edition || ""} onChange={value => set("edition", value || null)} />
        <AdminInput label="Pages" value={product.pages == null ? "" : String(product.pages)} onChange={value => set("pages", value === "" ? null : Math.floor(Number(value)))} type="number" step="1" />
        <AdminInput label="Binding" value={product.binding || ""} onChange={value => set("binding", value || null)} />
        <AdminInput label="Collection" value={product.collection} onChange={value => set("collection", value)} />
        <AdminInput label="Series code" value={product.seriesCode} onChange={value => set("seriesCode", value)} />
          </div>
        </details>
    </div>}
    {tab === 1 && <div className="editor-grid">
        <AdminInput label="Price (INR)" value={price} onChange={setPrice} type="number" />
        <AdminInput label="Price (USD)" value={priceUsd} onChange={setPriceUsd} type="number" />
        <AdminInput label="MRP (INR)" value={product.mrp == null ? "" : String(product.mrp)} onChange={value => set("mrp", value === "" ? null : Number(value))} type="number" />
        <label className="min-w-0"><span className="a-label">Availability</span><select className="a-input" value={product.availability} onChange={event => set("availability", event.target.value as Availability)}><option value="available">Available</option><option value="unavailable">Unavailable</option><option value="preorder">Pre-order</option></select></label>
        <AdminInput label="SKU" value={product.sku} onChange={value => set("sku", value)} />
        <AdminInput label="Product code" value={product.productCode} onChange={value => set("productCode", value)} />
        <div className="editor-panel editor-full">
          <label className="editor-option"><input type="checkbox" checked={product.trackInventory}
            onChange={event => { set("trackInventory",event.target.checked); if (event.target.checked && product.stock == null) set("stock",0); }} />Track inventory</label>
          <label><span className="a-label">Copies in stock</span>
            <input className="a-input" type="number" disabled={!product.trackInventory} min={0} step={1} value={product.stock ?? ""}
              onChange={event => set("stock",event.target.value === "" ? null : Number(event.target.value))} />
          </label>
          <small>Leave tracking off when the current quantity is unknown.</small>
        </div>
        <label className="min-w-0 sm:col-span-2"><span className="a-label">Shipping note</span><textarea className="a-input min-h-16" value={product.shippingNote} onChange={event => set("shippingNote", event.target.value)} /></label>
    </div>}
    {tab === 2 && <div className="editor-stack">
      <AdminInput label="URL slug" value={slug} onChange={value => {setCustomSlug(true);set("slug",value.toLowerCase());}} />
      <label className="min-w-0 sm:col-span-2"><span className="a-label">Short description</span><textarea className="a-input min-h-20" value={product.shortDescription} onChange={event => set("shortDescription", event.target.value)} /></label>
        <label className="min-w-0 sm:col-span-2"><span className="a-label">Full description</span><textarea className="a-input min-h-32" value={product.description} onChange={event => set("description", event.target.value)} /></label>
      <details className="rounded-md border border-slate-200 p-4 dark:border-slate-700 sm:col-span-2">
              <summary className="cursor-pointer text-[13px] font-medium text-slate-700 dark:text-slate-300">Source and digital file metadata</summary>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <AdminInput label="Source URL" value={product.sourceUrl || ""} onChange={value => set("sourceUrl", value)} />
                <AdminInput label="Digital storage path" value={product.digitalStoragePath || ""} onChange={value => set("digitalStoragePath", value || null)} />
                <label className="min-w-0 sm:col-span-2"><span className="a-label">Source image paths (one per line)</span><textarea className="a-input min-h-20 font-mono text-xs" value={(product.sourceImages || []).join("\n")} onChange={event => set("sourceImages", event.target.value.split("\n").map(value => value.trim()).filter(Boolean))} /></label>
              </div>
            </details>
    </div>}
    {tab === 3 && <>
      <div className="editor-covers">
        {(["front","back"] as const).map(side => {
          const front = side === "front";
          const name = front ? "Front cover" : "Back cover";
          const url = (front ? product.image : product.backImage) || "";
          const previewUrl = url || (!front ? "/images/placeholder.jpg" : "");
          const valid = front ? validImage : validBackImage;
          const ref = front ? fileInput : backFileInput;
          const change = (path: string) => {
            setNotice("");
            if (front) set("image",path);
            else set("backImage",path || undefined);
          };
          return <div className="editor-cover" key={side}>
            <strong>{name}</strong>
            {previewUrl && valid ? <Image src={imageUrl(previewUrl)} alt={name + " preview"} width={94} height={138} unoptimized />
              : <span className="editor-placeholder"><ImageIcon size={25} /></span>}
            <input hidden ref={ref} type="file" accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={event => void uploadImage(event.target.files?.[0],side)} />
            <button type="button" className="a-btn a-btn-outline" disabled={uploading} aria-label={"Choose " + name.toLowerCase()} onClick={() => ref.current?.click()}>
              <Upload size={16} />Choose file
            </button>
            <button type="button" className="editor-link" aria-label={"Remove " + name.toLowerCase()} disabled={!url || uploading} onClick={() => change("")}>Remove</button>
            <input className="a-input" placeholder="Image URL or path" aria-label={name + " URL"} value={url} disabled={uploading} onChange={event => change(event.target.value.trim())} />
            {!valid && <small>Use a site path or HTTPS URL.</small>}
          </div>;
        })}
      </div>
      <p className="editor-help" role="status">{uploading ? "Uploading cover..." : "JPG, PNG, WebP or GIF up to 5 MB. The back cover is optional."}</p>
    </>}
  </AdminEditor>;
}

function AdminInput({ label, value, onChange, type = "text", step }: { label: string; value: string; onChange: (value: string) => void; type?: string; step?: string }) { return <label className="min-w-0"><span className="a-label">{label}</span><input className="a-input" type={type} min={type === "number" ? 0 : undefined} step={type === "number" ? step || "0.01" : undefined} value={value} onChange={event => onChange(event.target.value)} /></label>; }

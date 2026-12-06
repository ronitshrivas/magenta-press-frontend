"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { getClientFirebase } from "@/lib/firebase/client";
import { formatMoney, searchProducts } from "@/lib/commerce";
import type { Availability, Product, ProductType } from "@/types";

export function AdminProducts({ initialProducts }: { initialProducts: Product[] }) {
  const { products, categories, saveProduct, deleteProduct, mode, notify } = useStore();
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Product>();
  const visible = searchProducts(products, query);
  const fullProducts = useMemo(() => new Map(initialProducts.map(product => [product.id, product])), [initialProducts]);
  const edit = (id?: string) => {
    if (!id) { setEditing(blankProduct(categories[0]?.slug || "books")); return; }
    const full = fullProducts.get(id);
    if (full) setEditing(full);
    else notify("Open a published migrated product to edit its full record. Draft records are available through the authorized API.", "info");
  };
  return <section><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow muted">Catalogue management</p><h2 className="editorial-title mt-3 text-4xl">Products</h2></div><button className="button button-primary" onClick={() => edit()}><Plus size={16} />New product</button></div><label className="relative mt-7 block max-w-md"><Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 muted" /><input className="input pl-11" value={query} onChange={event => setQuery(event.target.value)} placeholder="Find by title, author or ID" /></label><div className="mt-6 overflow-x-auto border-t border-line"><table className="admin-table"><thead><tr><th>Product</th><th>Language</th><th>Price</th><th>Availability</th><th>Inventory</th><th className="relative"><span className="sr-only">Actions</span></th></tr></thead><tbody>{visible.map(product => <tr key={product.id}><td><div className="flex min-w-64 items-center gap-3"><span className="relative h-14 w-11 shrink-0 bg-surface"><Image src={product.image} alt="" fill sizes="44px" className="object-contain" /></span><span><Linkish slug={product.slug} title={product.title} /><span className="block text-xs muted">ID {product.id}</span></span></div></td><td>{product.language}</td><td>{formatMoney(product.priceMinor)}</td><td className="capitalize">{product.availability}</td><td>{product.trackInventory ? product.stock ?? 0 : "Not tracked"}</td><td><div className="flex gap-1"><button className="icon-button" onClick={() => edit(product.id)} aria-label={`Edit ${product.title}`}><Pencil size={15} /></button><button className="icon-button" onClick={() => { if (window.confirm(`Unpublish ${product.title}? Existing orders keep their product snapshot.`)) { const full = fullProducts.get(product.id); if (full) void deleteProduct(full); } }} aria-label={`Unpublish ${product.title}`}><Trash2 size={15} /></button></div></td></tr>)}</tbody></table></div><AnimatePresence>{editing && <ProductEditor product={editing} categories={categories.map(category => ({ id: category.slug, name: category.name }))} mode={mode} onClose={() => setEditing(undefined)} onSave={async product => { await saveProduct(product); setEditing(undefined); }} />}</AnimatePresence></section>;
}
function Linkish({ slug, title }: { slug: string; title: string }) { return <a href={`/${slug}`} target="_blank" className="block max-w-sm font-medium hover:text-action">{title}</a>; }
function blankProduct(category: string): Product { return { id: crypto.randomUUID(), slug: "", title: "", shortDescription: "", description: "", author: "", publisher: "MagentaPress", isbn10: null, isbn13: null, edition: null, pages: null, binding: null, type: "physical_book", category, categoryPath: [category], collection: "", series: "", seriesCode: "", language: "English", currency: "INR", price: 0, priceMinor: 0, mrp: null, sku: "", productCode: "", availability: "unavailable", stock: null, trackInventory: false, shippingNote: "Shipping is calculated at checkout.", sourceImages: [], image: "", images: [], editions: [], status: "draft", featured: false, searchText: "", sourceUrl: "" }; }

function ProductEditor({ product: initial, categories, mode, onClose, onSave }: { product: Product; categories: { id: string; name: string }[]; mode: "preview" | "firebase"; onClose: () => void; onSave: (product: Product) => Promise<void> }) {
  const [product, setProduct] = useState(initial);
  const [price, setPrice] = useState((initial.priceMinor / 100).toString());
  const [busy, setBusy] = useState(false);
  const { notify } = useStore();
  const set = <K extends keyof Product>(key: K, value: Product[K]) => setProduct(current => ({ ...current, [key]: value }));
  const upload = async (file?: File) => {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type) || file.size > 8 * 1024 * 1024) { notify("Choose a JPEG, PNG, WebP or AVIF image below 8 MB.", "error"); return; }
    setBusy(true);
    try {
      if (mode === "preview") {
        if (file.size > 1024 * 1024) throw new Error("Preview uploads are limited to 1 MB because they stay in browser storage.");
        const data = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = reject; reader.readAsDataURL(file); });
        set("image", data); set("images", [data]);
      } else {
        const firebase = getClientFirebase(); if (!firebase) throw new Error("Firebase Storage is not configured.");
        const path = `product-images/${crypto.randomUUID()}-${file.name.replace(/[^a-z0-9.-]/gi, "-").slice(-80)}`;
        const uploaded = await uploadBytes(ref(firebase.storage, path), file, { contentType: file.type });
        const url = await getDownloadURL(uploaded.ref); set("image", url); set("images", [url]);
      }
      notify("Product image uploaded");
    } catch (error) { notify(error instanceof Error ? error.message : "Upload failed", "error"); } finally { setBusy(false); }
  };
  const save = async () => {
    const amount = Number(price);
    if (!product.title.trim() || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(product.slug) || !product.author.trim() || !Number.isFinite(amount) || amount < 0 || !product.image) { notify("Title, hyphenated slug, author, valid price and product image are required.", "error"); return; }
    setBusy(true);
    try { await onSave({ ...product, title: product.title.trim(), slug: product.slug.trim(), priceMinor: Math.round(amount * 100), price: amount, categoryPath: [product.category], searchText: [product.title, product.author, product.language, product.series, product.isbn10, product.isbn13, product.sku].filter(Boolean).join(" ").toLowerCase(), images: product.images.length ? product.images : [product.image] }); } catch (error) { notify(error instanceof Error ? error.message : "Save failed", "error"); } finally { setBusy(false); }
  };
  return <><motion.button className="drawer-backdrop" onClick={onClose} aria-label="Close product editor" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} /><motion.div role="dialog" aria-modal="true" aria-labelledby="product-editor-title" className="modal-panel max-h-[94dvh] max-w-3xl overflow-auto p-6 sm:p-8" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 15 }}><div className="flex items-center justify-between"><h3 id="product-editor-title" className="editorial-title text-3xl">{initial.title ? "Edit product" : "New product"}</h3><button className="icon-button" onClick={onClose}><X size={18} /></button></div><div className="mt-6 grid gap-4 sm:grid-cols-2"><AdminInput label="Title *" value={product.title} onChange={value => set("title", value)} /><AdminInput label="URL slug *" value={product.slug} onChange={value => set("slug", value.toLowerCase())} /><AdminInput label="Author *" value={product.author} onChange={value => set("author", value)} /><AdminInput label="Language" value={product.language} onChange={value => set("language", value)} /><AdminInput label="Price (INR) *" value={price} onChange={setPrice} type="number" /><AdminInput label="SKU / product code" value={product.sku} onChange={value => { set("sku", value); set("productCode", value); }} /><label><span className="label">Category</span><select className="input" value={product.category} onChange={event => set("category", event.target.value)}>{categories.map(category => <option value={category.id} key={category.id}>{category.name}</option>)}</select></label><label><span className="label">Type</span><select className="input" value={product.type} onChange={event => set("type", event.target.value as ProductType)}>{["physical_book", "ebook", "audiobook", "dvd", "cd", "usb", "digital"].map(type => <option key={type}>{type}</option>)}</select></label><label><span className="label">Availability</span><select className="input" value={product.availability} onChange={event => set("availability", event.target.value as Availability)}><option value="available">Available</option><option value="unavailable">Unavailable</option><option value="preorder">Pre-order</option></select></label><label><span className="label">Publication</span><select className="input" value={product.status} onChange={event => set("status", event.target.value as Product["status"])}><option value="draft">Draft</option><option value="published">Published</option></select></label><AdminInput label="ISBN-13" value={product.isbn13 || ""} onChange={value => set("isbn13", value || null)} /><AdminInput label="Series" value={product.series} onChange={value => { set("series", value); set("collection", value); }} /><label className="sm:col-span-2"><span className="label">Short description</span><textarea className="input min-h-20 py-3" value={product.shortDescription} onChange={event => set("shortDescription", event.target.value)} /></label><label className="sm:col-span-2"><span className="label">Full description</span><textarea className="input min-h-32 py-3" value={product.description} onChange={event => set("description", event.target.value)} /></label><div className="border border-line p-4 sm:col-span-2"><span className="label">Product image *</span><div className="flex flex-wrap items-center gap-5">{product.image && <span className="relative h-32 w-24 bg-surface"><Image src={product.image} alt="Product preview" fill unoptimized className="object-contain" /></span>}<div><input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={event => void upload(event.target.files?.[0])} className="max-w-full text-sm" /><p className="mt-2 text-xs muted">Validated image types only. Storage rules enforce MIME and size again.</p></div></div></div><label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" checked={product.featured} onChange={event => set("featured", event.target.checked)} />Featured title</label><label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" checked={product.trackInventory} onChange={event => { set("trackInventory", event.target.checked); if (event.target.checked && product.stock === null) set("stock", 0); }} />Track inventory</label></div><div className="mt-7 flex justify-end gap-3"><button className="button button-secondary" onClick={onClose}>Cancel</button><button className="button button-primary" disabled={busy} onClick={() => void save()}>{busy ? "Saving…" : "Save product"}</button></div></motion.div></>;
}
function AdminInput({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (value: string) => void; type?: string }) { return <label><span className="label">{label}</span><input className="input" type={type} min={type === "number" ? 0 : undefined} step={type === "number" ? "0.01" : undefined} value={value} onChange={event => onChange(event.target.value)} /></label>; }

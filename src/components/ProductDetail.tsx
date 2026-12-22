"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Heart, MapPin, Minus, Plus, ShoppingBag, Truck, X } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { imageUrl } from "@/lib/image-url";
import { ProductCard } from "@/components/ProductCard";
import { formatMoney, isServiceablePincode } from "@/lib/commerce";
import type { Product, ProductSummary } from "@/types";

export function ProductDetail({ product, related }: { product: Product; related: ProductSummary[] }) {
  const { addToCart, toggleWishlist, wishlist, user, shipping } = useStore();
  const router = useRouter();
  const [quantity, setQuantity] = useState(1);
  const [backFace, setBackFace] = useState(false);
  const [tab, setTab] = useState<"description" | "details" | "delivery">("description");
  const [pincode, setPincode] = useState("");
  const [pinResult, setPinResult] = useState<"serviceable" | "unserviceable" | null>(null);
  const wished = wishlist.includes(product.id);
  const available = product.availability === "available";
  const checkPincode = () => setPinResult(isServiceablePincode(pincode, shipping) ? "serviceable" : "unserviceable");
  const buyNow = async () => { await addToCart(product, quantity); router.push(user ? "/checkout" : "/login?next=/checkout"); };
  const details = [["Author", product.author], ["Publisher", product.publisher], ["Language", product.language], ["ISBN-10", product.isbn10], ["ISBN-13", product.isbn13], ["Edition", product.edition], ["Pages", product.pages], ["Binding", product.binding], ["Product code", product.productCode || product.sku]];
  return <>
    <div className="shell py-8 md:py-14">
      <nav className="mb-8 flex flex-wrap items-center gap-2 text-xs muted" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span><Link href={`/shop/${product.category}`}>{product.category}</Link><span>/</span><span aria-current="page" className="max-w-[50vw] truncate text-ink">{product.title}</span></nav>
      <div className="grid gap-10 md:grid-cols-12 lg:gap-16">
        <div className="md:col-span-6 lg:col-span-5"><div className="border border-line bg-surface p-8 sm:p-14 md:sticky md:top-32"><div className="relative aspect-[4/5]"><Image src={imageUrl(backFace && product.backImage ? product.backImage : product.image)} alt={`${product.title} ${backFace ? "back cover" : "front cover"}`} fill priority sizes="(max-width: 768px) 85vw, 40vw" className="object-contain transition-opacity" /></div>{product.backImage && <div className="mt-5 flex justify-center gap-2" aria-label="Choose cover side">{([false, true] as const).map(isBack => <button key={String(isBack)} type="button" aria-pressed={backFace === isBack} onClick={() => setBackFace(isBack)} className={`min-h-10 border px-4 text-xs ${backFace === isBack ? "border-ink text-ink" : "border-line muted"}`}>{isBack ? "Back cover" : "Front cover"}</button>)}</div>}</div><p className="mt-3 text-center text-[11px] muted">{backFace ? "Back cover" : "Front cover"} of this edition.</p></div>
        <div className="md:col-span-6 lg:col-span-7">
          <p className="eyebrow text-action">{product.collection} · {product.language}</p>
          <h1 className="editorial-title mt-5 text-4xl sm:text-5xl lg:text-6xl">{product.title}</h1>
          <p className="mt-5 text-lg muted">{product.author}</p>
          <div className="mt-7 flex flex-wrap items-center gap-3"><span className="editorial-title text-4xl">{formatMoney(product.priceMinor)}</span>{product.mrp && product.mrp * 100 > product.priceMinor && <del className="muted">{formatMoney(product.mrp * 100)}</del>}<span className={`border px-2 py-1 text-xs ${available ? "border-[var(--success)] text-[var(--success)]" : "border-[var(--error)] text-[var(--error)]"}`}>{available ? "Available" : "Out of stock"}</span></div>
          {product.shortDescription && <p className="mt-7 max-w-xl leading-7 muted">{product.shortDescription}</p>}
          <div className="mt-8 flex flex-wrap gap-3">
            <div className="flex h-12 items-center border border-line"><button className="grid h-full w-11 place-items-center hover:bg-surface disabled:opacity-40" onClick={() => setQuantity(value => Math.max(1, value - 1))} disabled={quantity <= 1} aria-label="Decrease quantity"><Minus size={15} /></button><output className="w-10 text-center" aria-live="polite">{quantity}</output><button className="grid h-full w-11 place-items-center hover:bg-surface" onClick={() => setQuantity(value => Math.min(10, value + 1))} disabled={quantity >= 10} aria-label="Increase quantity"><Plus size={15} /></button></div>
            <button className="button button-secondary flex-1 sm:flex-none" disabled={!available} onClick={() => void addToCart(product, quantity)}><ShoppingBag size={17} />{available ? "Add to cart" : "Out of stock"}</button>
            <button className="button button-primary flex-1 sm:flex-none" disabled={!available} onClick={() => void buyNow()}>{available ? "Buy now" : "Out of stock"}<ArrowRight size={16} /></button>
            <button className="icon-button h-12 w-12" onClick={() => { if (!user) window.location.href = `/login?next=/${product.slug}`; else void toggleWishlist(product.id); }} aria-label={wished ? "Remove from wishlist" : "Add to wishlist"} aria-pressed={wished}><Heart size={18} fill={wished ? "currentColor" : "none"} /></button>
          </div>
          <div className="mt-6 max-w-sm">
            <label htmlFor="pincode-check" className="eyebrow muted">Check delivery</label>
            <div className="mt-2 flex h-11 items-stretch border border-line">
              <span className="grid w-10 place-items-center border-r border-line muted"><MapPin size={15} /></span>
              <input id="pincode-check" inputMode="numeric" maxLength={6} value={pincode} onChange={event => { setPincode(event.target.value.replace(/\D/g, "").slice(0, 6)); setPinResult(null); }} placeholder="Enter 6-digit pincode" className="min-w-0 flex-1 bg-transparent px-3 text-sm outline-none" onKeyDown={event => { if (event.key === "Enter") checkPincode(); }} />
              <button type="button" className="shrink-0 px-4 text-sm font-medium text-action disabled:opacity-40" disabled={pincode.length !== 6} onClick={checkPincode}>Check</button>
            </div>
            {pinResult === "serviceable" && <p className="mt-2 flex items-center gap-2 text-sm text-[var(--success)]"><Truck size={15} /> Delivers to {pincode} · {shipping.deliveryEstimate || "estimated 3–7 business days"}</p>}
            {pinResult === "unserviceable" && <p className="mt-2 flex items-center gap-2 text-sm text-[var(--error)]"><X size={15} /> Sorry, we don&apos;t deliver to {pincode} yet.</p>}
          </div>
          <div className="mt-8 border-y border-line py-5 text-sm"><p className="flex gap-3"><Check size={17} className="shrink-0 text-action" /><span>{product.shippingNote || "Shipping is calculated at checkout."}</span></p><p className="mt-3 flex gap-3"><Check size={17} className="shrink-0 text-action" /><span>Secure server-validated checkout. Prices and stock are always confirmed by the server.</span></p></div>
          {product.editions.length > 0 && <div className="mt-7"><h2 className="text-sm font-medium">Other language editions</h2><div className="mt-3 flex flex-wrap gap-2">{product.editions.map(edition => <Link key={`${edition.title}-${edition.language}`} href={`/${edition.slug}`} className={`min-h-11 border px-4 py-3 text-sm ${edition.slug === product.slug ? "border-ink" : "border-line hover:border-action hover:text-action"}`}>{edition.language}</Link>)}</div></div>}
        </div>
      </div>
    </div>
    <section className="border-t border-line bg-surface">
      <div className="narrow-shell py-12 md:py-16">
        <div className="flex gap-7 overflow-x-auto border-b border-line" role="tablist" aria-label="Product information">{(["description", "details", "delivery"] as const).map(item => <button key={item} role="tab" aria-selected={tab === item} onClick={() => setTab(item)} className={`min-h-12 shrink-0 border-b-2 px-1 text-sm capitalize ${tab === item ? "border-action text-action" : "border-transparent"}`}>{item}</button>)}</div>
        <div className="py-8" role="tabpanel">
          {tab === "description" && <div className="max-w-3xl whitespace-pre-line leading-8">{product.description || product.shortDescription || "No editorial description was available in the verified public catalogue."}</div>}
          {tab === "details" && <dl className="grid gap-x-10 sm:grid-cols-2">{details.map(([label, value]) => <div key={String(label)} className="grid grid-cols-[120px_1fr] gap-4 border-b border-line py-4 text-sm"><dt className="muted">{label}</dt><dd>{value ?? "Not provided"}</dd></div>)}</dl>}
          {tab === "delivery" && <div className="max-w-2xl space-y-4 text-sm leading-7"><p>{product.shippingNote || "Shipping options are calculated from the active shipping configuration."}</p><p>Exact inventory quantities were not exposed by the source catalogue and are therefore not shown. Availability is managed separately in the admin inventory.</p><p>For returns and cancellations, sign in to your account and open the relevant order.</p></div>}
        </div>
      </div>
    </section>
    {related.length > 0 && <section className="shell section-space"><div className="mb-8 flex items-end justify-between"><div><p className="eyebrow muted">Continue exploring</p><h2 className="editorial-title mt-3 text-4xl">Related books</h2></div><Link href={`/shop/${product.category}`} className="hidden items-center gap-2 text-sm sm:flex">View all<ArrowRight size={16} /></Link></div><div className="grid grid-cols-2 border-l border-t border-line md:grid-cols-4">{related.slice(0, 4).map(item => <ProductCard key={item.id} product={item} />)}</div></section>}
  </>;
}

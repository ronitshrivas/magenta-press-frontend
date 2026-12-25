"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { api } from "@/lib/api";
import { calculateShipping, formatMoney, isServiceablePincode } from "@/lib/commerce";
import { imageUrl } from "@/lib/image-url";
import type { Quote } from "@/types";

export function CartClient() {
  const { cart, products, updateQuantity, removeFromCart, shipping, user, currency } = useStore();
  const [pincode, setPincode] = useState("");
  const [pinResult, setPinResult] = useState<boolean | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);

  // Match cart lines to currency-localized backend product summaries so switching INR/USD
  // updates displayed prices immediately without any client-side currency math.
  const localizedLines = useMemo(() => {
    const productById = new Map(products.map(item => [item.id, item]));
    return cart.map(line => {
      const match = productById.get(line.bookId);
      const useMatch = match && (match.currency || "INR").toUpperCase() === currency;
      const unitMinor = useMatch ? match.priceMinor : line.priceMinor;
      const lineCurrency = useMatch ? match.currency : (line.currency || "INR");
      return { ...line, displayPriceMinor: unitMinor, displayCurrency: lineCurrency };
    });
  }, [cart, products, currency]);

  useEffect(() => {
    if (!user || !cart.length) { setQuote(null); return; }
    let active = true;
    const params = new URLSearchParams();
    params.set("currency", currency);
    if (/^\d{6}$/.test(pincode)) params.set("pincode", pincode);
    api.get<Quote>(`checkout/quote?${params.toString()}`)
      .then(value => { if (active) setQuote(value); })
      .catch(() => { if (active) setQuote(null); });
    return () => { active = false; };
  }, [user, cart, currency, pincode]);

  if (!cart.length) {
    return (
      <div className="narrow-shell section-space text-center">
        <ShoppingBag size={34} strokeWidth={1.3} className="mx-auto muted" />
        <p className="eyebrow mt-7 muted">Your selection</p>
        <h1 className="type-page-title mt-4">Your cart is waiting.</h1>
        <p className="type-body mx-auto mt-5 max-w-md muted">
          Browse books by language, explore the editor’s selection, or search for a particular title.
        </p>
        <Link href="/shop/books" className="button button-primary mt-8">Explore books<ArrowRight size={16} /></Link>
      </div>
    );
  }

  const allMatchSelectedCurrency = localizedLines.every(line => (line.displayCurrency || "INR").toUpperCase() === currency);
  const displayCurrency = quote?.currency || (allMatchSelectedCurrency ? currency : (localizedLines[0]?.displayCurrency || "INR"));
  const localSubtotal = localizedLines.reduce((sum, line) => sum + line.displayPriceMinor * line.quantity, 0);
  const subtotal = quote?.subtotalMinor ?? localSubtotal;
  const hasServerShipping = quote !== null;
  const shippingCost = hasServerShipping
    ? quote.shippingMinor
    : (displayCurrency.toUpperCase() === "INR" ? calculateShipping(localSubtotal, shipping) : null);
  const total = quote?.totalMinor ?? (subtotal + (shippingCost ?? 0));

  return (
    <div className="shell section-space pt-10">
      <p className="eyebrow muted">Your selection</p>
      <h1 className="type-page-title mt-4">Shopping cart</h1>
      <div className="mt-10 grid gap-12 lg:grid-cols-[1fr_360px]">
        <div className="border-t border-line">
          {localizedLines.map(line => (
            <article key={line.bookId} className="grid grid-cols-[88px_1fr] gap-4 border-b border-line py-6 sm:grid-cols-[110px_1fr_auto] sm:gap-6">
              <Link href={`/${line.slug}`} className="relative aspect-[4/5] bg-surface p-2">
                <Image src={imageUrl(line.image)} alt={`${line.title} cover`} fill sizes="110px" className="object-contain p-2" />
              </Link>
              <div>
                <p className="eyebrow text-muted">{line.language}</p>
                <Link href={`/${line.slug}`} className="editorial-title mt-2 block text-[1.375rem] leading-snug hover:text-action">{line.title}</Link>
                <p className="mt-1.5 text-sm muted">{line.author}</p>
                <p className="price mt-2.5 sm:hidden">{formatMoney(line.displayPriceMinor, line.displayCurrency)}</p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <div className="flex h-11 items-center border border-line">
                    <button className="grid h-full w-10 place-items-center hover:bg-surface" onClick={() => void updateQuantity(line.bookId, line.quantity - 1)} aria-label={`Decrease ${line.title} quantity`}><Minus size={14} /></button>
                    <output className="w-8 text-center text-sm">{line.quantity}</output>
                    <button className="grid h-full w-10 place-items-center hover:bg-surface" onClick={() => void updateQuantity(line.bookId, line.quantity + 1)} disabled={line.quantity >= 10} aria-label={`Increase ${line.title} quantity`}><Plus size={14} /></button>
                  </div>
                  <button className="flex min-h-11 items-center gap-2 text-xs muted hover:text-[var(--error)]" onClick={() => void removeFromCart(line.bookId)}><Trash2 size={14} />Remove</button>
                </div>
              </div>
              <div className="col-start-2 text-right sm:col-start-auto">
                <p className="price">{formatMoney(line.displayPriceMinor * line.quantity, line.displayCurrency)}</p>
                {line.quantity > 1 && <p className="mt-1 text-xs muted">{formatMoney(line.displayPriceMinor, line.displayCurrency)} each</p>}
              </div>
            </article>
          ))}
          <Link href="/shop/books" className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm text-action">Continue browsing<ArrowRight size={15} /></Link>
        </div>

        <aside className="h-fit border border-line bg-surface p-6 lg:sticky lg:top-32">
          <h2 className="editorial-title text-3xl">Order summary</h2>
          <dl className="mt-6 space-y-4 border-b border-line pb-6 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="muted">Subtotal</dt>
              <dd className="price">{formatMoney(subtotal, displayCurrency)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="muted">Estimated shipping</dt>
              <dd className={shippingCost === null ? "text-xs muted" : "price"}>
                {shippingCost === null ? "Calculated at checkout" : (shippingCost ? formatMoney(shippingCost, displayCurrency) : "Free")}
              </dd>
            </div>
          </dl>
          <div className="flex items-end justify-between gap-4 py-6">
            <span>Total</span>
            <strong className="editorial-title text-3xl font-medium">{formatMoney(total, displayCurrency)}</strong>
          </div>
          <Link href={user ? "/checkout" : "/login?next=/checkout"} className="button button-primary w-full">Continue to checkout<ArrowRight size={16} /></Link>
          <form className="mt-7 border-t border-line pt-6" onSubmit={event => { event.preventDefault(); setPinResult(isServiceablePincode(pincode, shipping)); }}>
            <label className="label" htmlFor="cart-pincode">Delivery estimate</label>
            <div className="flex gap-2">
              <input id="cart-pincode" className="input min-w-0" inputMode="numeric" maxLength={6} value={pincode} onChange={event => { setPincode(event.target.value.replace(/\D/g, "")); setPinResult(null); }} placeholder="6-digit PIN code" />
              <button className="button button-secondary px-4" disabled={pincode.length !== 6}>Check</button>
            </div>
            {pinResult !== null && (
              <p className={`mt-3 text-xs ${pinResult ? "text-[var(--success)]" : "text-[var(--error)]"}`} aria-live="polite">
                {pinResult ? "This PIN passes the active delivery validation. Final availability is confirmed at checkout." : "Delivery is not configured for this PIN code."}
              </p>
            )}
            <p className="mt-3 text-[11px] muted">Final shipping and currency totals are confirmed at checkout.</p>
          </form>
        </aside>
      </div>
    </div>
  );
}

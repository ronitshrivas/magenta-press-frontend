"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { api } from "@/lib/api";
import { calculateShipping, formatMoney, isServiceablePincode } from "@/lib/commerce";
import { coverUrl } from "@/lib/image-url";
import type { Quote } from "@/types";

export function CartClient({ onClose }: { onClose?: () => void }) {
  const { cart, cartCount, subtotalMinor, updateQuantity, removeFromCart, shipping, user, currency } = useStore();
  const [pincode, setPincode] = useState("");
  const [pinResult, setPinResult] = useState<boolean | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);

  const unpriced = cart.some(line => !line.currency);
  useEffect(() => {
    if (unpriced || onClose || !user || !cart.length) { setQuote(null); return; }
    let active = true;
    const params = new URLSearchParams();
    params.set("currency", currency);
    if (/^\d{6}$/.test(pincode)) params.set("pincode", pincode);
    api.get<Quote>(`checkout/quote?${params.toString()}`)
      .then(value => { if (active) setQuote(value); })
      .catch(() => { if (active) setQuote(null); });
    return () => { active = false; };
  }, [user, cart, currency, pincode, onClose, unpriced]);

  const displayCurrency = currency;
  const subtotal = subtotalMinor;
  const currentQuote = quote?.currency === currency && quote.subtotalMinor === subtotal ? quote : null;
  const shippingCost = currentQuote?.shippingMinor ?? (currency === "INR" ? calculateShipping(subtotal, shipping) : null);
  const total = currentQuote?.totalMinor ?? (subtotal + (shippingCost ?? 0));

  const checkout = unpriced ? <p role="status">Switch currency or remove books without a price to continue.</p> : <Link href={user ? "/checkout" : "/login?next=/checkout"} onClick={onClose} className="btn primary">
    {onClose ? "Checkout" : "Continue to checkout"}<ArrowRight size={16} />
  </Link>;
  const empty = <div className="bag-empty">
    <ShoppingBag size={31} /><h3>Your bag is empty</h3>
    <p>Browse the collection to choose your first book.</p>
    <Link className="btn primary" onClick={onClose} href="/shop/books">Browse books <ArrowRight size={16} /></Link>
  </div>;
  const rows = <div className="bag-rows">
    {cart.map(line => <article key={line.bookId} className="bag-item">
      <Link className="cover" href={"/" + line.slug} onClick={onClose}>
        <Image src={coverUrl({...line, id:line.bookId})} alt={line.title + " cover"} fill sizes="90px" />
      </Link>
      <div>
        <h3><Link href={"/" + line.slug} onClick={onClose}>{line.title}</Link></h3>
        <small>{line.language} &middot; {line.type === "physical_book" ? "Paperback" : line.type === "ebook" ? "E-book" : line.type}</small>
        <div className="row">
          <div className="bag-steps">
            <button className="ibtn" onClick={() => void updateQuantity(line.bookId,line.quantity - 1)} aria-label={"Decrease " + line.title + " quantity"}><Minus size={15} /></button>
            <output>{line.quantity}</output>
            <button className="ibtn" disabled={line.quantity >= 10} onClick={() => void updateQuantity(line.bookId,line.quantity + 1)} aria-label={"Increase " + line.title + " quantity"}><Plus size={15} /></button>
          </div>
          <button className="ibtn" onClick={() => void removeFromCart(line.bookId)} aria-label={"Remove " + line.title}><Trash2 size={16} /></button>
        </div>
      </div>
      <strong>{line.currency ? formatMoney(line.lineTotalMinor,line.currency) : currency + " unavailable"}</strong>
    </article>)}
  </div>;
  const subtotalRow = !unpriced && <div className="spread"><b>Subtotal</b><strong>{formatMoney(subtotal,displayCurrency)}</strong></div>;
  if (onClose) return <div className="bag-inner">
    <div className="spread bag-head"><h2>Your bag ({cartCount})</h2><button className="ibtn" aria-label="Close bag" onClick={onClose}><X size={20} /></button></div>
    {cart.length ? <>
      {rows}
      <div className="bag-total">
        {subtotalRow}
        <p>Delivery is calculated at checkout.</p>
        {checkout}
        <button className="btn" onClick={onClose}>Continue browsing</button>
        <Link href="/cart" className="link" onClick={onClose}>View full bag</Link>
      </div>
    </> : empty}
  </div>;

  return <div className="press">
    <section className="wrap press-section bag-page">
      <p className="eyebrow">Your selection</p><h1>Shopping cart</h1>
      {cart.length ? <div className="bag-layout">
        <div>{rows}<Link href="/shop/books" className="link">Continue browsing <ArrowRight size={16} /></Link></div>
        <aside className="bag-summary">
          <h2>Order summary</h2>
          {subtotalRow}
          {!unpriced && <><div className="spread"><span>Estimated shipping</span><span>{shippingCost === null ? "Calculated at checkout" : shippingCost ? formatMoney(shippingCost,displayCurrency) : "Free"}</span></div>
          <div className="spread bag-grand"><b>Total</b><strong>{formatMoney(total,displayCurrency)}</strong></div></>}
          {checkout}
          <form onSubmit={event => { event.preventDefault(); setPinResult(isServiceablePincode(pincode,shipping)); }}>
            <label htmlFor="cart-pincode">Delivery estimate</label>
            <div className="row">
              <input id="cart-pincode" inputMode="numeric" maxLength={6} value={pincode} onChange={event => { setPincode(event.target.value.replace(/\D/g,"")); setPinResult(null); }} placeholder="6-digit PIN code" />
              <button className="btn" disabled={pincode.length !== 6}>Check</button>
            </div>
            <p role="status">{pinResult === null ? "Final shipping is confirmed at checkout." : pinResult ? "Delivery is available for this PIN code." : "Delivery is not configured for this PIN code."}</p>
          </form>
        </aside>
      </div> : empty}
    </section>
  </div>;
}

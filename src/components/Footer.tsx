"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { FormEvent, useState } from "react";
import { useStore } from "@/components/StoreProvider";
import { BookLoader } from "@/components/BookLoader";

export function Footer() {
  const { subscribe, notify } = useStore();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true);
    try { await subscribe(email); setEmail(""); }
    catch (error) { notify(error instanceof Error ? error.message : "Newsletter signup failed. Please try again.", "error"); }
    finally { setBusy(false); }
  };
  return <footer className="border-t border-line bg-surface">
    <div className="shell grid gap-12 py-14 md:grid-cols-12 md:py-20">
      <div className="md:col-span-5">
        <p className="eyebrow mb-4">The MagentaPress letter</p>
        <h2 className="editorial-title max-w-md text-4xl">New books, new translations, considered voices.</h2>
        <form onSubmit={submit} className="mt-7 flex max-w-lg" aria-label="Newsletter subscription">
          <label htmlFor="newsletter-email" className="sr-only">Email address</label>
          <input id="newsletter-email" className="input rounded-none" required type="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="Your email address" />
          <button className="button button-ink shrink-0" disabled={busy} type="submit">{busy && <BookLoader size="sm" label="Subscribing" />}{busy ? "Saving" : "Subscribe"}{!busy && <ArrowUpRight size={16} />}</button>
        </form>
      </div>
      <div className="grid grid-cols-2 gap-8 text-sm md:col-span-7 md:grid-cols-3">
        <div><p className="eyebrow mb-5">Explore</p><ul className="space-y-3"><li><Link href="/shop/books">Books</Link></li><li><Link href="/page/e-books">E-books</Link></li><li><Link href="/bookstores">Bookstores</Link></li><li><Link href="/page/wholesale-bulk-orders">Bulk orders</Link></li></ul></div>
        <div><p className="eyebrow mb-5">The press</p><ul className="space-y-3"><li><Link href="/page/about">About us</Link></li><li><Link href="/page/about-sri-m">About Sri M</Link></li><li><Link href="/news">News</Link></li><li><Link href="/enquiry">Enquiry</Link></li></ul></div>
        <div><p className="eyebrow mb-5">Help</p><ul className="space-y-3"><li><Link href="/page/contact-us">Contact</Link></li><li><Link href="/page/shipping-and-delivery-policy">Shipping & delivery</Link></li><li><Link href="/page/refund-cancellation-policy">Returns & cancellations</Link></li><li><Link href="/page/privacy-policy">Privacy</Link></li><li><Link href="/page/terms-conditions">Terms</Link></li></ul></div>
      </div>
    </div>
    <div className="border-t border-line">
      <div className="shell flex flex-col gap-6 py-7 text-sm md:flex-row md:items-center md:justify-between">
        <div><a href="mailto:info@magentapress.in">info@magentapress.in</a><p className="muted mt-1">Sales & advice: +91 63630 83590 · +91 93430 71537</p></div>
        <div className="flex items-center gap-2">
          <a className="flex min-h-11 items-center gap-1 border-b border-line text-xs" href="https://www.facebook.com/magentapress.in" target="_blank" rel="noreferrer">Facebook<ArrowUpRight size={14} /></a>
          <a className="flex min-h-11 items-center gap-1 border-b border-line text-xs" href="https://www.instagram.com/magentapresspublication" target="_blank" rel="noreferrer">Instagram<ArrowUpRight size={14} /></a>
          <a className="flex min-h-11 items-center gap-1 border-b border-line text-xs" href="https://youtube.com/c/TheSatsangFoundation" target="_blank" rel="noreferrer">YouTube<ArrowUpRight size={14} /></a>
        </div>
        <p className="muted">© {new Date().getFullYear()} MagentaPress</p>
      </div>
    </div>
  </footer>;
}

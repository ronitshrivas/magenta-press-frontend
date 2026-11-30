"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Menu, Search, ShoppingBag, UserRound, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/components/StoreProvider";

const navigation = [
  { href: "/shop/books", label: "Books" },
  { href: "/samples", label: "Free samples" },
  { href: "/page/about-sri-m", label: "Sri M" },
  { href: "/page/about", label: "The press" }
];

export function Header() {
  const { cartCount, products, cms, mode, user } = useStore();
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => { setMenuOpen(false); setSearchOpen(false); }, [pathname]);
  useEffect(() => {
    if (!searchOpen && !menuOpen) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") { setSearchOpen(false); setMenuOpen(false); } };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [searchOpen, menuOpen]);
  useEffect(() => {
    if (searchOpen) {
      setRecent(JSON.parse(localStorage.getItem("magentapress-recent-searches") || "[]"));
      window.setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [searchOpen]);

  const runSearch = () => {
    const value = query.trim();
    if (!value) return;
    const next = [value, ...recent.filter(item => item !== value)].slice(0, 5);
    localStorage.setItem("magentapress-recent-searches", JSON.stringify(next));
    router.push(`/search?q=${encodeURIComponent(value)}`);
    setSearchOpen(false);
  };
  const suggestions = query.trim() ? products.filter(product => `${product.title} ${product.author} ${product.language}`.toLowerCase().includes(query.toLowerCase().trim())).slice(0, 5) : [];

  return <>
    <div className="bg-ink px-4 py-2 text-center text-xs tracking-wide text-paper">
      {cms.announcement} <Link href="/page/shipping-and-delivery-policy" className="ml-2 underline underline-offset-4">Delivery information</Link>
      {mode === "preview" && <span className="ml-3 border-l border-paper/40 pl-3 opacity-80">Preview workspace · local changes only</span>}
    </div>
    <header className="sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur">
      <div className="shell flex h-20 items-center justify-between gap-5">
        <button className="icon-button md:hidden" onClick={() => setMenuOpen(true)} aria-label="Open navigation"><Menu size={22} /></button>
        <Link href="/" className="flex min-w-0 items-center gap-3" aria-label="MagentaPress home">
          <Image src="/assets/logos/magentapress-logo.png" alt="" width={45} height={45} priority />
          <span className="hidden text-sm font-medium tracking-[.17em] sm:block">MAGENTAPRESS</span>
        </Link>
        <nav className="hidden items-center gap-8 text-sm md:flex" aria-label="Primary navigation">
          {navigation.map(item => <Link key={item.href} href={item.href} className={`py-3 transition-colors hover:text-action ${pathname === item.href ? "text-action" : ""}`}>{item.label}</Link>)}
        </nav>
        <div className="flex items-center">
          <button className="icon-button" onClick={() => setSearchOpen(true)} aria-label="Search books"><Search size={20} /></button>
          <Link className="icon-button hidden sm:inline-flex" href={user ? "/account" : "/login"} aria-label={user ? "Your account" : "Sign in"}><UserRound size={20} /></Link>
          <Link className="icon-button relative" href="/cart" aria-label={`Cart with ${cartCount} items`}><ShoppingBag size={20} />
            <span className="absolute right-0 top-0 grid h-5 min-w-5 place-items-center bg-action px-1 text-[10px] font-medium text-paper">{cartCount}</span>
          </Link>
        </div>
      </div>
    </header>

    <AnimatePresence>
      {searchOpen && <>
        <motion.button aria-label="Close search" className="drawer-backdrop" onClick={() => setSearchOpen(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
        <motion.div role="dialog" aria-modal="true" aria-label="Search catalogue" className="fixed left-1/2 top-4 z-50 max-h-[90dvh] w-[min(760px,calc(100vw-24px))] -translate-x-1/2 overflow-auto border border-line bg-paper p-5 md:top-12 md:p-8" initial={{ opacity: 0, scale: .98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: .98 }} transition={{ duration: .18 }}>
          <div className="mb-6 flex items-center justify-between"><p className="eyebrow">Search the collection</p><button className="icon-button" onClick={() => setSearchOpen(false)} aria-label="Close search"><X size={20} /></button></div>
          <form onSubmit={event => { event.preventDefault(); runSearch(); }} className="flex items-center border-b border-ink">
            <label htmlFor="global-search" className="sr-only">Search title, author, language or code</label>
            <input ref={inputRef} id="global-search" className="min-w-0 flex-1 border-0 bg-transparent py-4 font-editorial text-2xl outline-none md:text-3xl" value={query} onChange={event => setQuery(event.target.value)} placeholder="Title, author, language…" />
            <button className="icon-button" type="submit" aria-label="Submit search"><ArrowRight size={22} /></button>
          </form>
          {!query && recent.length > 0 && <div className="mt-7"><p className="eyebrow mb-3 muted">Recent searches</p><div className="flex flex-wrap gap-2">{recent.map(item => <button key={item} className="badge min-h-11 hover:border-ink" onClick={() => setQuery(item)}>{item}</button>)}</div></div>}
          {query && <div className="mt-4 divide-y divide-line">
            {suggestions.map(product => <Link key={product.id} href={`/${product.slug}`} className="flex min-h-16 items-center justify-between gap-4 py-3 hover:text-action"><span><span className="block font-editorial text-xl">{product.title}</span><span className="text-sm muted">{product.author} · {product.language}</span></span><ArrowRight size={17} /></Link>)}
            {!suggestions.length && <div className="py-8"><p>No quick matches. Search the full catalogue for “{query}”.</p><button onClick={runSearch} className="button button-secondary mt-4">See all results</button></div>}
          </div>}
        </motion.div>
      </>}
      {menuOpen && <>
        <motion.button aria-label="Close navigation" className="drawer-backdrop" onClick={() => setMenuOpen(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
        <motion.aside role="dialog" aria-modal="true" aria-label="Navigation" className="drawer-panel p-6" initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ duration: .2, ease: "easeOut" }}>
          <div className="flex items-center justify-between"><Image src="/assets/logos/magentapress-logo.png" alt="MagentaPress" width={48} height={48} /><button className="icon-button" onClick={() => setMenuOpen(false)} aria-label="Close navigation"><X /></button></div>
          <nav className="mt-12 divide-y divide-line" aria-label="Mobile navigation">
            {[{ href: "/", label: "Home" }, ...navigation, { href: "/page/e-books", label: "E-books" }, { href: "/bookstores", label: "Bookstores" }, { href: user ? "/account" : "/login", label: user ? "Your account" : "Login / Join" }].map(item => <Link key={item.href} href={item.href} className="flex min-h-16 items-center justify-between font-editorial text-3xl">{item.label}<ArrowRight size={18} /></Link>)}
          </nav>
          <p className="absolute bottom-8 left-6 right-6 text-sm muted">Thoughtfully published. Carefully produced.</p>
        </motion.aside>
      </>}
    </AnimatePresence>
  </>;
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Heart, LayoutDashboard, MapPin, Package, Settings } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { BookLoader } from "@/components/BookLoader";

const links = [{ href: "/account", label: "Overview", icon: LayoutDashboard }, { href: "/account/orders", label: "Orders", icon: Package }, { href: "/account/wishlist", label: "Wishlist", icon: Heart }, { href: "/account/addresses", label: "Addresses", icon: MapPin }, { href: "/account/library", label: "Digital library", icon: BookOpen }, { href: "/account/settings", label: "Settings", icon: Settings }];
export function AccountLayout({ children }: { children: React.ReactNode }) {
  const { user, hydrated } = useStore();
  const pathname = usePathname();
  if (!hydrated) return <div className="book-loader-pageview" aria-busy="true"><BookLoader size="lg" label="Loading account" /></div>;
  if (!user) return <div className="narrow-shell section-space text-center"><h1 className="editorial-title text-5xl">Your account awaits.</h1><p className="mt-4 muted">Sign in to view orders, saved books and digital purchases.</p><Link href={`/login?next=${encodeURIComponent(pathname)}`} className="button button-primary mt-7">Sign in or register</Link></div>;
  return <div className="shell section-space pt-10">
    <div className="border-b border-line pb-8"><p className="eyebrow muted">Your MagentaPress account</p><h1 className="editorial-title mt-4 text-4xl break-words md:text-5xl">Hello, {user.displayName.split(" ")[0]}.</h1></div>
    <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[210px_1fr]">
      <aside className="min-w-0"><nav className="flex gap-1 overflow-x-auto border-b border-line pb-3 lg:block lg:space-y-1 lg:border-b-0" aria-label="Account navigation">{links.map(({ href, label, icon: Icon }) => { const active = href === "/account" ? pathname === href : pathname.startsWith(href); return <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`flex min-h-11 shrink-0 items-center gap-3 whitespace-nowrap px-3 text-sm ${active ? "bg-ink text-paper" : "hover:bg-surface hover:text-action"}`}><Icon size={16} />{label}</Link>; })}</nav></aside>
      <div className="min-w-0">{children}</div>
    </div>
  </div>;
}

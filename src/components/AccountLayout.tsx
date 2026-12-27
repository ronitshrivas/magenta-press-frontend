"use client";

import Link from "next/link";
import { AuthForm } from "./AuthForm";
import { usePathname, useRouter } from "next/navigation";
import { BookOpen, Heart, LayoutDashboard, LogOut, MapPin, Package, Settings } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { BookLoader } from "@/components/BookLoader";

const links = [{ href: "/account", label: "Overview", icon: LayoutDashboard }, { href: "/account/orders", label: "Orders", icon: Package }, { href: "/account/wishlist", label: "Wishlist", icon: Heart }, { href: "/account/addresses", label: "Addresses", icon: MapPin }, { href: "/account/library", label: "Digital library", icon: BookOpen }, { href: "/account/settings", label: "Settings", icon: Settings }];
export function AccountLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, hydrated, logout } = useStore();
  const pathname = usePathname();
  if (!hydrated) return <div className="book-loader-pageview" aria-busy="true"><BookLoader size="lg" label="Loading account" /></div>;
  if (!user) return <AuthForm mode="login" next={pathname} forgotPasswordHref="/forgot-password" />;

  const current = links.find(link => link.href === pathname || (link.href !== "/account" && pathname.startsWith(link.href + "/"))) ?? links[0];
  const signOut = async () => { await logout(); router.push("/"); };
  return <div className="reader-account shell">
    <div className="press account-heading">
      <p className="eyebrow">Your Magenta Press account</p>
      <h1>Hello, {user.displayName.trim().split(/\s+/)[0] || user.email}.</h1>
    </div>
    <div className="account-body">
      <aside className="press">
        <div className="account-jump">
          <select aria-label="Account section" value={current.href} onChange={event => router.push(event.target.value)}>
            {links.map(link => <option key={link.href} value={link.href}>{link.label}</option>)}
          </select>
          <button className="btn small" onClick={signOut}><LogOut size={16} />Sign out</button>
        </div>
        <nav aria-label="Account navigation">
          {links.map(({href,label,icon:Icon}) => <Link key={href} href={href} aria-current={href === current.href ? "page" : undefined}>
            <Icon size={19} />{label}
          </Link>)}
          <button onClick={signOut}><LogOut size={19} />Sign out</button>
        </nav>
      </aside>
      <div className="account-panel">{children}</div>
    </div>
  </div>;
}

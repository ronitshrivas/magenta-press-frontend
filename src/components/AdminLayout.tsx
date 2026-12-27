"use client";

import { useEffect, useState } from "react";
import { PressBrand } from "./Header";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Boxes, ArrowUpRight, Store, PanelLeft, LogOut, FileText, LayoutGrid, Mail, Menu, Moon, Package, Search, Settings, Shield, ShoppingBag, Sun, Tags, Users, X } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { BookLoader } from "@/components/BookLoader";
import { AdminCommandPalette } from "@/components/AdminCommandPalette";
import type { AdminCapability } from "@/types";

const navGroups: { heading: string; items: { href: string; label: string; icon: typeof LayoutGrid; capability?: AdminCapability }[] }[] = [
  {
    heading: "Analytics",
    items: [{ href: "/admin", label: "Overview", icon: LayoutGrid }, { href: "/admin/visitors", label: "Visitors", icon: BarChart3, capability: "settings" }],
  },
  {
    heading: "Commerce",
    items: [
      { href: "/admin/orders", label: "Orders", icon: ShoppingBag, capability: "orders" },
      { href: "/admin/products", label: "Products", icon: Package, capability: "products" },
      { href: "/admin/categories", label: "Categories", icon: Tags, capability: "products" },
      { href: "/admin/inventory", label: "Inventory", icon: Boxes, capability: "products" },
    ],
  },
  {
    heading: "Customers & Storefront",
    items: [
      { href: "/admin/customers", label: "Customers & Roles", icon: Users, capability: "customers" },
      { href: "/admin/newsletter", label: "Newsletter subscribers", icon: Mail, capability: "customers" },
      { href: "/admin/content", label: "Homepage & Pages", icon: FileText, capability: "content" },
      { href: "/admin/news", label: "News & Stories", icon: FileText, capability: "content" },
    ],
  },
  {
    heading: "Administration",
    items: [
      { href: "/admin/settings", label: "Shipping & Settings", icon: Settings, capability: "settings" },
      { href: "/admin/audit", label: "Audit Log", icon: Shield, capability: "settings" },
    ],
  },
];

const PAGE_TITLES: [RegExp, string][] = [
  [/^\/admin$/, "Overview"],
  [/^\/admin\/visitors/, "Visitors"],
  [/^\/admin\/orders/, "Orders"],
  [/^\/admin\/products/, "Products"],
  [/^\/admin\/categories/, "Categories"],
  [/^\/admin\/customers/, "Customers & Roles"],
  [/^\/admin\/newsletter/, "Newsletter subscribers"],
  [/^\/admin\/inventory/, "Inventory"],
  [/^\/admin\/content/, "Homepage & Pages"],
  [/^\/admin\/news/, "News & Stories"],
  [/^\/admin\/settings/, "Shipping & Settings"],
  [/^\/admin\/audit/, "Audit Log"],
];

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, role, capabilities, hydrated, logout } = useStore();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileNavOpen(false);
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(prev => !prev);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  useEffect(() => {
    try {
      setDarkMode(localStorage.getItem("magentapress_admin_dark") === "1");
    } catch {
      // Storage unavailable
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", darkMode);
    try {
      localStorage.setItem("magentapress_admin_dark", darkMode ? "1" : "0");
    } catch {
      // Storage unavailable
    }
    return () => root.classList.remove("dark");
  }, [darkMode]);

  const pageTitle = PAGE_TITLES.find(([pattern]) => pattern.test(pathname))?.[1] || "Administration";

  if (!hydrated) {
    return (
      <div className="admin-console admin-gate flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="w-64 space-y-3">
          <div className="flex min-h-40 items-center justify-center rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"><BookLoader size="lg" label="Loading admin panel" /></div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="admin-console admin-gate flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950 px-4">
        <div className="a-card w-full max-w-md p-8 text-center">
          <div className="press"><PressBrand /></div>
          <p className="a-eyebrow mt-5">Restricted workspace</p>
          <h1 className="a-title mt-1 text-2xl">Administrator sign in.</h1>
          <p className="mt-3 text-[13px] text-slate-500 dark:text-slate-400">Use an account with an approved administrative role.</p>
          <Link href="/login?next=/admin" className="a-btn a-btn-rose mt-6 w-full">Sign in</Link>
        </div>
      </div>
    );
  }

  if (!role) {
    return (
      <div className="admin-console admin-gate flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950 px-4">
        <div className="a-card w-full max-w-md p-8 text-center">
          <div className="press"><PressBrand /></div>
          <p className="a-eyebrow mt-5">Permission required</p>
          <h1 className="a-title mt-1 text-2xl">No admin role is assigned.</h1>
          <p className="mt-3 text-[13px] text-slate-500 dark:text-slate-400">Ask a super admin to grant a role. Hiding this page is not treated as authorization — every API call is verified by the server.</p>
          <Link href="/account" className="a-btn a-btn-outline mt-6 w-full">Return to account</Link>
        </div>
      </div>
    );
  }

  const initials = (user.displayName || user.email).split(/\s+/).map(part => part[0]).join("").slice(0,2).toUpperCase();
  const visibleGroups = navGroups
    .map(group => ({ ...group, items: group.items.filter(item => !item.capability || capabilities.includes(item.capability)) }))
    .filter(group => group.items.length > 0);

  const sidebarContent = (
    <div className="admin-sidebar flex h-full flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="press workspace-brand">
        <PressBrand />
        <button onClick={() => setMobileNavOpen(false)} className="a-icon-btn lg:hidden" aria-label="Close menu"><X size={18} /></button>
      </div>

      <nav className="workspace-nav" aria-label="Admin navigation">
        {visibleGroups.map(group => (
          <div key={group.heading}>
            <div className="workspace-group">{group.heading}</div>
            <div className="space-y-0.5">
              {group.items.map(({ href, label, icon: Icon }) => {
                const active = href === "/admin" ? pathname === href : pathname.startsWith(href);
                return (
                  <Link
                    key={href}
                    aria-current={active ? "page" : undefined}
                    href={href}
                    onClick={() => setMobileNavOpen(false)}
                    className={`flex w-full items-center gap-2.5 whitespace-nowrap rounded px-2.5 py-2 text-[13px] font-medium transition-colors ${
                      active
                        ? "bg-[#701B3F] text-white"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-slate-100"
                    }`}
                  >
                    <Icon className="h-[19px] w-[19px] shrink-0" />
                    <span className="truncate">{label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="workspace-mountains" />
      <div className="operator">
        <span>{initials}</span>
        <div><strong>{user.displayName || user.email}</strong><small>{role.replaceAll("_"," ")}</small></div>
        <button className="a-icon-btn" aria-label="Sign out" onClick={() => void logout()}><LogOut size={17} /></button>
      </div>
    </div>
  );

  return (
    <div className="admin-console flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Desktop sidebar */}
      {!collapsed && <aside className="sticky top-0 hidden h-screen w-[244px] shrink-0 lg:block">{sidebarContent}</aside>}

      {/* Mobile drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/50" onClick={() => setMobileNavOpen(false)} />
          <div className="relative z-10 h-full w-[264px] max-w-[85vw]">{sidebarContent}</div>
        </div>
      )}

      {/* Main content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="workspace-bar">
          <button className="a-icon-btn hidden lg:inline-flex" aria-label="Toggle sidebar" aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)}><PanelLeft size={20} /></button>
          <button className="a-icon-btn lg:hidden" aria-label="Open navigation" onClick={() => setMobileNavOpen(true)}><Menu size={21} /></button>
          <div className="press lg:hidden"><PressBrand /></div>
          <h1 className="sr-only">{pageTitle}</h1>
          <button className="workspace-search" aria-label="Search workspace" onClick={() => setSearchOpen(true)}>
            <Search size={19} /><span>Search books, orders, customers&hellip;</span><kbd>Ctrl K</kbd>
          </button>
          <Link className="workspace-store" href="/" aria-label="View storefront"><Store size={18} /><span>View storefront</span><ArrowUpRight size={15} /></Link>
          <button className="a-icon-btn" onClick={() => setDarkMode(!darkMode)} aria-label={darkMode ? "Use light theme" : "Use dark theme"}>
            {darkMode ? <Sun size={19} /> : <Moon size={19} />}
          </button>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>

      <AdminCommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}

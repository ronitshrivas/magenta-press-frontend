"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Boxes, ChevronRight, ExternalLink, FileText, LayoutGrid, Mail, Menu, Moon, Package, Search, Settings, Shield, ShoppingBag, Sun, Tags, Users, X } from "lucide-react";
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
  const { user, role, capabilities, hydrated } = useStore();
  const pathname = usePathname();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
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
      <div className="admin-console flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="w-64 space-y-3">
          <div className="flex min-h-40 items-center justify-center rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"><BookLoader size="lg" label="Loading admin panel" /></div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="admin-console flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950 px-4">
        <div className="a-card w-full max-w-md p-8 text-center">
          <span className="mx-auto flex h-9 w-9 items-center justify-center rounded bg-rose-900 font-display text-xs font-bold text-white">MP</span>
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
      <div className="admin-console flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950 px-4">
        <div className="a-card w-full max-w-md p-8 text-center">
          <span className="mx-auto flex h-9 w-9 items-center justify-center rounded bg-rose-900 font-display text-xs font-bold text-white">MP</span>
          <p className="a-eyebrow mt-5">Permission required</p>
          <h1 className="a-title mt-1 text-2xl">No admin role is assigned.</h1>
          <p className="mt-3 text-[13px] text-slate-500 dark:text-slate-400">Ask a super admin to grant a role. Hiding this page is not treated as authorization — every API call is verified by the server.</p>
          <Link href="/account" className="a-btn a-btn-outline mt-6 w-full">Return to account</Link>
        </div>
      </div>
    );
  }

  const initials = (user.email || "A").slice(0, 2).toUpperCase();
  const visibleGroups = navGroups
    .map(group => ({ ...group, items: group.items.filter(item => !item.capability || capabilities.includes(item.capability)) }))
    .filter(group => group.items.length > 0);

  const sidebarContent = (
    <div className="flex h-full flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      {/* Brand lockup */}
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 px-4 dark:border-slate-800">
        <Link href="/admin" onClick={() => setMobileNavOpen(false)} className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-rose-900 font-display text-xs font-bold text-white">MP</span>
          <div className="min-w-0">
            <div className="truncate font-display text-sm font-semibold text-slate-900 dark:text-slate-100">MagentaPress</div>
            <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">Operations Console</div>
          </div>
        </Link>
        <button onClick={() => setMobileNavOpen(false)} className="a-icon-btn lg:hidden" aria-label="Close menu">
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Quick search trigger */}
      <div className="border-b border-slate-100 p-3 dark:border-slate-800/80">
        <button
          onClick={() => setSearchOpen(true)}
          className="flex w-full items-center justify-between gap-2 rounded border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-500 transition-colors hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-400 dark:hover:border-slate-600"
        >
          <span className="inline-flex items-center gap-2">
            <Search className="h-3.5 w-3.5" />
            <span>Search workspace...</span>
          </span>
          <kbd className="rounded border border-slate-200 px-1 font-mono text-[10px] text-slate-400 dark:border-slate-700">⌘K</kbd>
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-3" aria-label="Admin navigation">
        {visibleGroups.map(group => (
          <div key={group.heading}>
            <div className="mb-1.5 px-2.5 text-[11px] font-medium text-slate-400 dark:text-slate-500">{group.heading}</div>
            <div className="space-y-0.5">
              {group.items.map(({ href, label, icon: Icon }) => {
                const active = href === "/admin" ? pathname === href : pathname.startsWith(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setMobileNavOpen(false)}
                    className={`flex w-full items-center gap-2.5 whitespace-nowrap rounded px-2.5 py-2 text-[13px] font-medium transition-colors ${
                      active
                        ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-slate-100"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0 opacity-85" />
                    <span className="truncate">{label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Signed-in operator footer */}
      <div className="shrink-0 border-t border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-slate-900 text-xs font-semibold text-white dark:bg-slate-700">{initials}</div>
            <div className="min-w-0">
              <div className="truncate text-xs font-medium text-slate-900 dark:text-slate-100">{user.email}</div>
              <div className="text-[11px] capitalize text-slate-500 dark:text-slate-400">{role.replaceAll("_", " ")}</div>
            </div>
          </div>
          <button
            onClick={() => setDarkMode(value => !value)}
            title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
            aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
            className="shrink-0 rounded border border-slate-200 p-1.5 text-slate-600 transition-colors hover:bg-white dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>
        </div>
        <p className="mt-3 text-[11px] leading-4 text-slate-400 dark:text-slate-500">
          Every privileged mutation is authorized and audited by the server.
        </p>
      </div>
    </div>
  );

  return (
    <div className="admin-console flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-[252px] shrink-0 lg:block">{sidebarContent}</aside>

      {/* Mobile drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/50" onClick={() => setMobileNavOpen(false)} />
          <div className="relative z-10 h-full w-[264px] max-w-[85vw]">{sidebarContent}</div>
        </div>
      )}

      {/* Main content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/95 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              onClick={() => setMobileNavOpen(true)}
              className="a-icon-btn -ml-1.5 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden whitespace-nowrap text-slate-500 dark:text-slate-400 sm:inline">MagentaPress Operations</span>
              <ChevronRight className="hidden h-3.5 w-3.5 shrink-0 text-slate-400 sm:inline" />
              <h1 className="truncate font-display font-semibold text-slate-900 dark:text-slate-100">{pageTitle}</h1>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2.5">
            <Link href="/" className="a-btn a-btn-outline">
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Storefront</span>
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>

      <AdminCommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}

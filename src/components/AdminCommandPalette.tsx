"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, FileText, Package, Search } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { formatProductPrice } from "@/lib/commerce";

const PAGE_SHORTCUTS = [
  { href: "/admin", label: "Overview", hint: "Revenue, order volume & category charts" },
  { href: "/admin/orders", label: "Orders", hint: "Order fulfilment, tracking & requests" },
  { href: "/admin/products", label: "Products", hint: "Catalogue records, pricing & media" },
  { href: "/admin/categories", label: "Categories", hint: "Storefront taxonomy & ordering" },
  { href: "/admin/customers", label: "Customers & Roles", hint: "Customer directory & admin permissions" },
  { href: "/admin/inventory", label: "Inventory", hint: "Tracked stock & adjustments" },
  { href: "/admin/content", label: "Homepage & Pages", hint: "CMS content & enquiries" },
  { href: "/admin/settings", label: "Shipping & Settings", hint: "Rates, zones, pincodes & delivery estimate" },
  { href: "/admin/audit", label: "Audit Log", hint: "Privileged mutations & security trail" },
];

export function AdminCommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { products } = useStore();
  const router = useRouter();
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape" && open) onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const matchedPages = PAGE_SHORTCUTS.filter(page => !q || page.label.toLowerCase().includes(q) || page.hint.toLowerCase().includes(q)).slice(0, 5);
  const matchedProducts = q
    ? products.filter(product => product.title.toLowerCase().includes(q) || product.id.toLowerCase().includes(q) || product.category.toLowerCase().includes(q)).slice(0, 4)
    : [];

  const go = (href: string) => {
    router.push(href);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/45 px-4 pt-[12vh] backdrop-blur-[2px]" onClick={onClose}>
      <div
        className="w-full max-w-xl overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900"
        onClick={event => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Admin search"
      >
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <Search className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            autoFocus
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder="Jump to a page or find a product..."
            className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
          />
          <button onClick={onClose} className="rounded border border-slate-200 px-1.5 py-0.5 font-mono text-xs text-slate-500 hover:text-slate-800 dark:border-slate-700 dark:hover:text-slate-200">ESC</button>
        </div>

        <div className="max-h-[380px] divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
          {matchedPages.length > 0 && (
            <div className="p-2">
              <div className="px-2 py-1 text-[11px] font-medium text-slate-400">Pages</div>
              {matchedPages.map(page => (
                <button key={page.href} onClick={() => go(page.href)} className="flex w-full items-center justify-between gap-3 rounded px-2.5 py-2 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/70">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <FileText className="h-4 w-4 shrink-0 text-slate-400" />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100">{page.label}</div>
                      <div className="truncate text-xs text-slate-500 dark:text-slate-400">{page.hint}</div>
                    </div>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                </button>
              ))}
            </div>
          )}

          {matchedProducts.length > 0 && (
            <div className="p-2">
              <div className="px-2 py-1 text-[11px] font-medium text-slate-400">Products</div>
              {matchedProducts.map(product => (
                <button key={product.id} onClick={() => go("/admin/products")} className="flex w-full items-center justify-between gap-3 rounded px-2.5 py-2 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/70">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Package className="h-4 w-4 shrink-0 text-slate-400" />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">{product.title}</div>
                      <div className="truncate font-mono text-xs text-slate-500 dark:text-slate-400">{product.id}</div>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">{formatProductPrice(product)}</span>
                </button>
              ))}
            </div>
          )}

          {q && !matchedPages.length && !matchedProducts.length && (
            <p className="px-4 py-10 text-center text-xs text-slate-500 dark:text-slate-400">No pages or products match “{query}”.</p>
          )}
        </div>
      </div>
    </div>
  );
}

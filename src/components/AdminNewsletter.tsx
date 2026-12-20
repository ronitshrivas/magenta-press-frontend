"use client";

import { useCallback, useEffect, useState } from "react";
import { Mail, RefreshCw } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { BookLoader } from "@/components/BookLoader";
import { api } from "@/lib/api";
import type { PagedResult } from "@/types";

type Subscriber = {
  id: string;
  email: string;
  isActive: boolean;
  source: string;
  createdAt: string;
  unsubscribedAt: string | null;
};

export function AdminNewsletter() {
  const { notify } = useStore();
  const [page, setPage] = useState(1);
  const [activeOnly, setActiveOnly] = useState(true);
  const [result, setResult] = useState<PagedResult<Subscriber> | null>(null);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const value = await api.get<PagedResult<Subscriber>>(`admin/newsletter/subscribers?page=${page}&pageSize=100&activeOnly=${activeOnly}`);
      setResult(value);
    } catch (error) { notify(error instanceof Error ? error.message : "Subscribers could not be loaded", "error"); }
    finally { setLoading(false); }
  }, [activeOnly, notify, page]);
  useEffect(() => { void load(); }, [load]);

  return <div className="space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="a-eyebrow">Customers & storefront</p><h2 className="a-title mt-1 text-2xl">Newsletter subscribers</h2><p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Email addresses collected through the storefront newsletter form.</p></div><button className="a-btn a-btn-outline" disabled={loading} onClick={() => void load()}>{loading ? <BookLoader size="sm" label="Refreshing subscribers" /> : <RefreshCw size={14} />}Refresh</button></div>
    <section className="a-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800"><div className="flex items-center gap-2 text-sm"><Mail size={16} className="text-rose-700 dark:text-rose-400"/><span className="font-medium">{result?.totalItems ?? 0} {activeOnly ? "active subscribers" : "subscribers"}</span></div><label className="flex min-h-10 cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-300"><input type="checkbox" checked={activeOnly} onChange={event => { setPage(1); setActiveOnly(event.target.checked); }} />Active only</label></div>
      <div className="overflow-x-auto"><table className="admin-table"><thead><tr><th className="px-4">Email</th><th>Status</th><th>Source</th><th>Subscribed</th><th className="px-4">Unsubscribed</th></tr></thead><tbody>
        {result?.items.map(subscriber => <tr key={subscriber.id}><td className="px-4 font-medium text-slate-900 dark:text-slate-100">{subscriber.email}</td><td><span className={`inline-flex rounded-full px-2 py-1 text-[10px] font-medium ${subscriber.isActive ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"}`}>{subscriber.isActive ? "Active" : "Unsubscribed"}</span></td><td className="capitalize">{subscriber.source || "—"}</td><td className="whitespace-nowrap">{new Date(subscriber.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}</td><td className="px-4 whitespace-nowrap">{subscriber.unsubscribedAt ? new Date(subscriber.unsubscribedAt).toLocaleDateString("en-IN", { dateStyle: "medium" }) : "—"}</td></tr>)}
      </tbody></table></div>
      {!loading && !result?.items.length && <div className="px-5 py-12 text-center"><Mail className="mx-auto text-slate-400" size={22}/><p className="mt-3 text-sm text-slate-500 dark:text-slate-400">No {activeOnly ? "active " : ""}subscribers yet.</p></div>}
      {loading && <p className="flex items-center justify-center gap-3 px-5 py-8 text-xs text-slate-500"><BookLoader size="sm" label="Loading subscribers" />Loading subscribers…</p>}
      {result && result.totalPages > 1 && <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs dark:border-slate-800"><span className="text-slate-500">Page {result.page} of {result.totalPages}</span><div className="flex gap-2"><button className="a-btn a-btn-outline" disabled={!result.hasPrevious || loading} onClick={() => setPage(value => Math.max(1, value - 1))}>Previous</button><button className="a-btn a-btn-outline" disabled={!result.hasNext || loading} onClick={() => setPage(value => value + 1)}>Next</button></div></div>}
    </section>
  </div>;
}

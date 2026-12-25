"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Search } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { BookLoader } from "@/components/BookLoader";
import { api } from "@/lib/api";
import type { AuditLogEntry } from "@/types";

export default function AdminAuditPage() {
  const { notify } = useStore();
  const [entries, setEntries] = useState<AuditLogEntry[]>([]);
  const [limit, setLimit] = useState(100);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get<AuditLogEntry[]>(`admin/audit?limit=${limit}`);
      setEntries(data);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Audit log could not be loaded", "error");
    } finally {
      setLoading(false);
    }
  }, [limit, notify]);

  useEffect(() => { void load(); }, [load]);

  const q = query.trim().toLowerCase();
  const visible = entries.filter(entry =>
    !q || `${entry.actor} ${entry.action} ${entry.entity} ${entry.metadataJson}`.toLowerCase().includes(q)
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="a-eyebrow">Security & compliance</p>
          <h2 className="a-title mt-1 text-2xl">Audit log</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Append-only ledger of privileged administrative mutations.</p>
        </div>
        <div className="flex items-center gap-2">
          <select className="a-input w-28" value={limit} onChange={e => setLimit(Number(e.target.value))}>
            {[50, 100, 250, 500].map(n => <option key={n} value={n}>Last {n}</option>)}
          </select>
          <button type="button" className="a-btn a-btn-outline" disabled={loading} onClick={() => void load()}>
            <RefreshCw size={13} />Refresh
          </button>
        </div>
      </div>

      <div className="a-card flex items-center gap-3 p-3">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input className="a-input pl-8" value={query} onChange={e => setQuery(e.target.value)} placeholder="Filter actor, action, entity…" />
        </div>
        <span className="text-xs text-slate-500">{visible.length} entries</span>
      </div>

      <div className="a-card overflow-x-auto">
        <table className="admin-table">
          <thead>
            <tr>
              <th className="px-4">When</th>
              <th>Actor</th>
              <th>Action</th>
              <th>Entity</th>
              <th className="px-4">Metadata</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={5} className="py-10 text-center text-xs text-slate-500"><BookLoader size="sm" label="Loading audit log" /></td></tr>
            )}
            {visible.map(entry => (
              <tr key={entry.id}>
                <td className="whitespace-nowrap px-4 font-mono text-[11px] text-slate-500">
                  {new Date(entry.createdAt).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })}
                </td>
                <td className="font-mono text-[11px]">{entry.actor}</td>
                <td className="font-medium text-slate-900 dark:text-slate-100">{entry.action}</td>
                <td className="font-mono text-[11px]">{entry.entity}</td>
                <td className="px-4"><code className="block max-w-md truncate text-[11px] text-slate-500">{entry.metadataJson || "—"}</code></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && !visible.length && (
          <p className="py-12 text-center text-xs text-slate-500">No audit entries match this filter.</p>
        )}
      </div>
    </div>
  );
}

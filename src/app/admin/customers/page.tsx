"use client";

import { useEffect, useState } from "react";
import { Save, Search } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { api } from "@/lib/api";
import { BookLoader } from "@/components/BookLoader";
import type { AdminRole, Customer } from "@/types";

export default function CustomersAdmin() {
  const { capabilities, notify } = useStore();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [draftRoles, setDraftRoles] = useState<Record<string, string>>({});
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const canSetRoles = capabilities.includes("roles");
  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      setLoading(true);
      const q = query.trim();
      const suffix = q ? `?q=${encodeURIComponent(q)}` : "";
      api.get<Customer[]>(`admin/customers${suffix}`)
        .then(value => { if (active) setCustomers(value); })
        .catch(error => notify(error instanceof Error ? error.message : "Customers could not be loaded", "error"))
        .finally(() => { if (active) setLoading(false); });
    }, qDelay(query));
    return () => { active = false; window.clearTimeout(timer); };
  }, [notify, query]);
  const setRole = async (customer: Customer) => {
    const next = draftRoles[customer.id] ?? customer.role ?? "";
    try {
      await api.post("admin/roles", { userId: customer.id, role: next || null });
      setCustomers(current => current.map(item => item.id === customer.id ? { ...item, role: (next || undefined) as AdminRole | undefined } : item));
      notify("Administrative role updated");
    } catch (error) { notify(error instanceof Error ? error.message : "Role update failed", "error"); }
  };
  return (
    <div className="space-y-5">
      <div>
        <p className="a-eyebrow">Customer service & access</p>
        <h2 className="a-title mt-1 text-2xl">Customers & roles</h2>
        <p className="mt-2 max-w-2xl text-[13px] text-slate-500 dark:text-slate-400">Order counts come from the server. Role changes require the Super Admin capability and take effect on the account’s next sign-in or token refresh.</p>
      </div>

      <div className="a-card flex items-center gap-3 p-3">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input className="a-input pl-8" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search by name, email or phone…" />
        </div>
        <span className="text-xs text-slate-500">{customers.length} records</span>
      </div>

      <div className="a-card overflow-x-auto">
        <table className="admin-table">
          <thead>
            <tr><th className="px-4">Customer</th><th>UID</th><th>Orders</th><th>Joined</th><th className="px-4">Admin role</th></tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={5} className="py-10"><div className="flex items-center justify-center gap-3 text-xs text-slate-500"><BookLoader size="sm" label="Loading customers" />Loading customers…</div></td></tr>}
            {customers.map(customer => (
              <tr key={customer.id}>
                <td className="px-4">
                  <span className="font-medium text-slate-900 dark:text-slate-100">{customer.displayName}</span>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400">{customer.email}</span>
                </td>
                <td><span className="block max-w-52 truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">{customer.id}</span></td>
                <td className="font-mono tabular-nums">{customer.orderCount}</td>
                <td className="whitespace-nowrap text-[11px] text-slate-500 dark:text-slate-400">{new Date(customer.createdAt).toLocaleDateString("en-IN")}</td>
                <td className="px-4">
                  <div className="flex items-center gap-2">
                    <select
                      className="a-input w-40"
                      value={draftRoles[customer.id] ?? customer.role ?? ""}
                      onChange={event => setDraftRoles(current => ({ ...current, [customer.id]: event.target.value }))}
                      disabled={!canSetRoles}
                    >
                      <option value="">Customer</option>
                      {["super_admin", "admin", "product_manager", "order_manager", "content_manager"].map(item => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}
                    </select>
                    <button className="a-icon-btn" disabled={!canSetRoles} onClick={() => void setRole(customer)} aria-label="Save role"><Save size={15} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!customers.length && !loading && <p className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">No customer records in this view.</p>}
      </div>
    </div>
  );
}

function qDelay(value: string) { return value.trim() ? 250 : 0; }

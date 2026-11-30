"use client";

import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { adminFetch } from "@/lib/admin-client";
import type { AdminRole, UserProfile } from "@/types";

export default function CustomersAdmin() {
  const { mode, user, role, orders, notify } = useStore();
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(mode === "firebase");
  useEffect(() => { if (mode !== "firebase" || !role) { setLoading(false); return; } adminFetch<UserProfile[]>("/api/admin/customers").then(setCustomers).catch(error => notify(error.message, "error")).finally(() => setLoading(false)); }, [mode, role, notify]);
  const previewCustomers = user ? [{ uid: user.uid, email: user.email, displayName: user.displayName, role: user.role }] : [];
  const list = mode === "preview" ? previewCustomers : customers;
  const setRole = async (customer: UserProfile, next: string) => { try { await adminFetch("/api/admin/customers", "POST", { uid: customer.uid, role: next || null }); setCustomers(current => current.map(item => item.uid === customer.uid ? { ...item, role: next as AdminRole || undefined } : item)); notify("Administrative role updated"); } catch (error) { notify(error instanceof Error ? error.message : "Role update failed", "error"); } };
  return <section><p className="eyebrow muted">Customer service & access</p><h2 className="editorial-title mt-3 text-4xl">Customers & roles</h2><p className="mt-4 max-w-2xl text-sm muted">Customer order totals below are limited to the currently authorized order view. Role changes require the Super Admin capability and update Firebase custom claims on the server.</p><div className="mt-7 overflow-x-auto border-t border-line"><table className="admin-table"><thead><tr><th>Customer</th><th>UID</th><th>Known orders</th><th>Admin role</th></tr></thead><tbody>{list.map(customer => <tr key={customer.uid}><td><span className="font-medium">{customer.displayName}</span><span className="block text-xs muted">{customer.email}</span></td><td><span className="block max-w-52 truncate font-mono text-xs">{customer.uid}</span></td><td>{orders.filter(order => order.uid === customer.uid).length}</td><td>{mode === "preview" ? <span className="text-xs muted">Use the preview role selector above</span> : <div className="flex items-center gap-2"><select className="min-h-11 border border-line bg-paper px-2 text-xs" defaultValue={customer.role || ""} onChange={event => { const value = event.target.value; setCustomers(current => current.map(item => item.uid === customer.uid ? { ...item, role: value as AdminRole } : item)); }} disabled={role !== "super_admin"}><option value="">Customer</option>{["super_admin", "admin", "product_manager", "order_manager", "content_manager"].map(item => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</select><button className="icon-button" disabled={role !== "super_admin"} onClick={() => void setRole(customer, customer.role || "")} aria-label="Save role"><Save size={15} /></button></div>}</td></tr>)}</tbody></table>{!list.length && !loading && <p className="border-b border-line py-10 text-center text-sm muted">No customer records in this view.</p>}</div>{mode === "preview" && <p className="mt-5 text-xs muted">Preview does not simulate a customer directory or role claims. Use Firebase emulator mode for those integration tests.</p>}</section>;
}

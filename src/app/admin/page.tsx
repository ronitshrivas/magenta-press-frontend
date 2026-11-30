"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { useAdminOrders } from "@/hooks/useAdminOrders";
import { formatMoney } from "@/lib/commerce";

export default function AdminDashboard() {
  const { products, categories, enquiries, mode } = useStore();
  const { orders, loading } = useAdminOrders();
  const paid = orders.filter(order => order.paymentStatus === "succeeded");
  const revenue = paid.reduce((sum, order) => sum + order.totalMinor, 0);
  const pending = orders.filter(order => ["confirmed", "processing"].includes(order.status)).length;
  return <><p className="eyebrow muted">Store overview</p><h2 className="editorial-title mt-3 text-4xl">Today’s workspace</h2><div className="mt-7 grid gap-px border border-line bg-line sm:grid-cols-2 xl:grid-cols-4">{[{ label: "Verified product records", value: products.length }, { label: "Orders in view", value: loading ? "—" : orders.length }, { label: "Awaiting fulfilment", value: loading ? "—" : pending }, { label: "Verified paid revenue", value: loading ? "—" : formatMoney(revenue) }].map(item => <div key={item.label} className="min-h-36 bg-paper p-5"><p className="text-xs muted">{item.label}</p><strong className="editorial-title mt-6 block text-3xl font-normal">{item.value}</strong></div>)}</div><div className="mt-10 grid gap-10 xl:grid-cols-2"><section><div className="mb-4 flex items-center justify-between"><h3 className="editorial-title text-3xl">Recent orders</h3><Link href="/admin/orders" className="flex items-center gap-2 text-xs">Manage<ArrowRight size={14} /></Link></div><div className="border-t border-line">{orders.slice(0, 5).map(order => <Link href="/admin/orders" key={order.id} className="flex justify-between gap-4 border-b border-line py-4 text-sm"><span><span className="block">{order.id}</span><span className="text-xs muted">{order.email}</span></span><span className="text-right"><span className="block">{formatMoney(order.totalMinor)}</span><span className="text-xs capitalize muted">{order.status.replaceAll("_", " ")}</span></span></Link>)}{!orders.length && <p className="border-b border-line py-8 text-sm muted">No orders in the current {mode} data view.</p>}</div></section><section><h3 className="editorial-title mb-4 text-3xl">Catalogue & enquiries</h3><div className="divide-y divide-line border-y border-line"><Link href="/admin/categories" className="flex justify-between py-4 text-sm"><span>Active categories</span><strong>{categories.length}</strong></Link><Link href="/admin/products" className="flex justify-between py-4 text-sm"><span>Unavailable products</span><strong>{products.filter(product => product.availability !== "available").length}</strong></Link><div className="flex justify-between py-4 text-sm"><span>Open enquiries</span><strong>{enquiries.filter(item => item.status === "new").length}</strong></div></div><div className="mt-5 border border-line bg-surface p-5 text-xs leading-5 muted">Revenue includes only orders with server-verified or explicitly labelled emulator payment status. Preview figures are not business analytics.</div></section></div></>;
}

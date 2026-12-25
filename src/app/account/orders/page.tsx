"use client";

import Link from "next/link";
import { ArrowRight, Package } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { formatMoney } from "@/lib/commerce";

export default function OrdersPage() {
  const { orders } = useStore();
  return <section><div className="mb-7"><p className="eyebrow muted">Purchase history</p><h2 className="editorial-title mt-3 text-4xl">Orders & payments</h2></div>
    {orders.length ? <div className="border-t border-line">{orders.map(order => <article key={order.id} className="border-b border-line py-6"><div className="flex flex-wrap items-start justify-between gap-4"><div><Link href={`/account/orders/${order.id}`} className="editorial-title text-2xl hover:text-action">{order.id}</Link><p className="mt-1 text-xs muted">Placed {new Date(order.createdAt).toLocaleDateString("en-IN", { dateStyle: "long" })}</p></div><div className="text-right"><p className="price">{formatMoney(order.totalMinor, order.currency)}</p><p className="mt-1 text-xs capitalize muted">{order.paymentStatus} payment</p></div></div><div className="mt-4 flex flex-wrap items-center justify-between gap-4"><div><span className="inline-block border border-line px-2 py-1 text-xs capitalize">{order.status.replaceAll("_", " ")}</span><p className="mt-3 max-w-lg text-sm muted">{order.items.map(item => item.title).join(", ")}</p></div><Link href={`/account/orders/${order.id}`} className="flex min-h-11 items-center gap-2 text-sm text-action">Order details<ArrowRight size={14} /></Link></div></article>)}</div> : <div className="border-y border-line py-16 text-center"><Package className="mx-auto muted" /><h3 className="editorial-title mt-4 text-3xl">No orders yet.</h3><p className="mt-3 text-sm muted">When you check out, order status and payment history will appear here.</p><Link href="/shop/books" className="button button-primary mt-6">Find a book</Link></div>}
  </section>;
}

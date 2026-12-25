"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, Heart, Package } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { formatMoney } from "@/lib/commerce";

export default function AccountPage() {
  const { orders, wishlist, user } = useStore();
  const paidByCurrency = orders
    .filter(order => order.paymentStatus === "succeeded")
    .reduce<Record<string, number>>((totals, order) => {
      const code = (order.currency || "INR").toUpperCase();
      totals[code] = (totals[code] ?? 0) + order.totalMinor;
      return totals;
    }, {});
  const spentEntries = Object.entries(paidByCurrency);
  const spentSummary = spentEntries.length
    ? spentEntries.map(([code, amount]) => formatMoney(amount, code)).join(" + ")
    : formatMoney(0, "INR");

  return (
    <>
      <section className="grid gap-px border border-line bg-line sm:grid-cols-3">
        {[
          { label: "Orders", value: orders.length, href: "/account/orders", icon: Package },
          { label: "Saved books", value: wishlist.length, href: "/account/wishlist", icon: Heart },
          {
            label: "Digital purchases",
            value: orders.flatMap(order => order.items).filter(item => item.type !== "physical_book" && orders.find(order => order.items.includes(item))?.paymentStatus === "succeeded").length,
            href: "/account/library",
            icon: BookOpen,
          },
        ].map(({ label, value, href, icon: Icon }) => (
          <Link href={href} key={label} className="min-h-36 bg-paper p-5 hover:bg-surface">
            <Icon size={18} className="muted" />
            <strong className="editorial-title mt-5 block text-4xl font-normal">{value}</strong>
            <span className="text-sm muted">{label}</span>
          </Link>
        ))}
      </section>

      <section className="mt-10">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="editorial-title text-3xl">Recent orders</h2>
          <Link href="/account/orders" className="flex items-center gap-2 text-sm">View all<ArrowRight size={14} /></Link>
        </div>
        {orders.length ? (
          <div className="border-t border-line">
            {orders.slice(0, 3).map(order => (
              <Link key={order.id} href={`/account/orders/${order.id}`} className="grid gap-3 border-b border-line py-5 sm:grid-cols-[1fr_auto_auto] sm:items-center">
                <span>
                  <span className="block font-medium break-all">{order.id}</span>
                  <span className="text-xs muted">{new Date(order.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })} · {order.items.length} items</span>
                </span>
                <span className="text-sm capitalize muted">{order.status.replaceAll("_", " ")}</span>
                <span className="price">{formatMoney(order.totalMinor, order.currency)}</span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="border-y border-line py-10">
            <p className="muted">No orders yet. Your completed orders will appear here.</p>
            <Link href="/shop/books" className="button button-secondary mt-5">Browse books</Link>
          </div>
        )}
      </section>

      <p className="mt-10 text-xs muted">{user?.email} · lifetime paid total {spentSummary} across settled orders.</p>
    </>
  );
}

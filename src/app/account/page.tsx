"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, Heart, Package } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { AccountOrders } from "@/components/AccountOrders";
import { formatMoney } from "@/lib/commerce";

export default function AccountPage() {
  const { orders, wishlist } = useStore();
  const paid = orders.filter(order => order.paymentStatus === "succeeded");
  const digitalCount = paid.flatMap(order => order.items).filter(item => item.type !== "physical_book").length;
  const totals = new Map<string,number>();
  for (const order of paid) {
    const currency = order.currency || "INR";
    totals.set(currency,(totals.get(currency) ?? 0) + order.totalMinor);
  }
  return <section>
    <div className="account-stats">
      {[
        { label: "Orders", value: orders.length, href: "/account/orders", icon: Package },
        { label: "Saved books", value: wishlist.length, href: "/account/wishlist", icon: Heart },
        { label: "Digital books", value: digitalCount, href: "/account/library", icon: BookOpen }
      ].map(({label,value,href,icon:Icon}) =>
        <Link href={href} key={label}><Icon size={20} /><strong>{value}</strong>{label}</Link>)}
    </div>
    <div className="account-title">
      <h2>Recent orders</h2><Link href="/account/orders">View all <ArrowRight size={16} /></Link>
    </div>
    <AccountOrders orders={orders.slice(0,3)} />
    {totals.size > 0 && <p className="mt-6 text-sm muted">Total paid across all orders · {[...totals].map(([currency,total]) => formatMoney(total,currency)).join(" + ")}</p>}
  </section>;
}

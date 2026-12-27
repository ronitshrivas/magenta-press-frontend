"use client";

import { AccountOrders } from "@/components/AccountOrders";
import { useStore } from "@/components/StoreProvider";

export default function OrdersPage() {
  const { orders } = useStore();
  return <section>
    <div className="account-title"><div><p className="eyebrow">Purchase history</p><h2>Orders &amp; payments</h2></div></div>
    <AccountOrders orders={orders} />
  </section>;
}

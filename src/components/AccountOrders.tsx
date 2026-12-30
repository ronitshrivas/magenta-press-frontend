import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronRight, Package } from "lucide-react";
import { formatMoney } from "@/lib/commerce";
import { coverUrl } from "@/lib/image-url";
import type { Order } from "@/types";

export function AccountOrders({ orders }: { orders: Order[] }) {
  if (!orders.length) return <div className="account-empty">
    <Package size={31} /><h3>No orders yet</h3><p>Your orders and payment history will appear here.</p>
    <Link href="/shop/books" className="button button-secondary">Find a book <ArrowRight size={16} /></Link>
  </div>;

  return <div className="press account-orders">
    {orders.map(order => {
      const first = order.items[0];
      const quantity = order.items.reduce((sum,item) => sum + item.quantity,0);
      return <Link key={order.id} href={"/account/orders/" + order.id} className="account-order">
        {first ? <span className="cover">
          <Image src={coverUrl({...first,id:first.bookId})} alt={first.title} fill sizes="46px" />
        </span> : <Package size={27} />}
        <span className="order-name">
          <strong>#{order.id}</strong>
          <small>{new Date(order.createdAt).toLocaleDateString("en-IN",{dateStyle:"medium"})} · {quantity} {quantity === 1 ? "item" : "items"}</small>
        </span>
        <span className="order-status">
          {order.status === "payment_pending" && order.paymentStatus !== "succeeded"
            ? "Pay now"
            : order.status.replaceAll("_"," ")}
        </span>
        <b>{formatMoney(order.totalMinor,order.currency)}</b><ChevronRight size={18} />
      </Link>;
    })}
  </div>;
}

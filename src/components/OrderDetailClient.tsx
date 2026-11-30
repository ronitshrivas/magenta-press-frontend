"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { ArrowLeft, PackageCheck } from "lucide-react";
import { DownloadButton } from "@/components/DownloadButton";
import { useStore } from "@/components/StoreProvider";
import { formatMoney } from "@/lib/commerce";

export function OrderDetailClient() {
  const { id } = useParams<{ id: string }>();
  const created = useSearchParams().get("created") === "1";
  const { orders, requestOrderAction, completeTestPayment, mode } = useStore();
  const order = orders.find(item => item.id === id);
  if (!order) return <div className="border-y border-line py-14"><h2 className="editorial-title text-4xl">Order not found.</h2><p className="mt-3 text-sm muted">It may belong to another account or may no longer be available in this browser’s preview.</p><Link href="/account/orders" className="button button-secondary mt-6">Back to orders</Link></div>;
  const canCancel = ["payment_pending", "confirmed", "processing"].includes(order.status) && !order.cancellationStatus;
  const canReturn = order.status === "delivered" && !order.returnStatus;
  return <section>
    <Link href="/account/orders" className="mb-6 inline-flex min-h-11 items-center gap-2 text-sm muted"><ArrowLeft size={15} />All orders</Link>
    {created && <div className="mb-7 border border-[var(--success)] bg-surface p-5"><p className="font-medium text-[var(--success)]">Order {order.id} was created.</p><p className="mt-1 text-sm muted">{mode === "preview" ? "This is a preview order. No payment was collected and nothing will be shipped." : "Payment is confirmed only after verified provider notification."}</p></div>}
    <div className="flex flex-wrap items-start justify-between gap-5"><div><p className="eyebrow muted">Order details</p><h2 className="editorial-title mt-3 text-4xl">{order.id}</h2><p className="mt-2 text-sm muted">{new Date(order.createdAt).toLocaleString("en-IN", { dateStyle: "long", timeStyle: "short" })}</p></div><div className="text-right"><p className="editorial-title text-3xl">{formatMoney(order.totalMinor)}</p><p className="text-xs capitalize muted">{order.paymentStatus}</p></div></div>
    <div className="mt-8 flex items-center gap-4 border-y border-line py-5"><PackageCheck className="text-action" /><div><p className="font-medium capitalize">{order.status.replaceAll("_", " ")}</p><p className="text-xs muted">{order.trackingCode ? `Tracking: ${order.trackingCode}` : "Tracking information will appear after dispatch."}</p></div></div>
    <div className="mt-8 border-t border-line">{order.items.map(item => <div key={item.productId} className="flex flex-wrap items-center justify-between gap-4 border-b border-line py-5"><div><Link href={`/${item.slug}`} className="font-medium hover:text-action">{item.title}</Link><p className="mt-1 text-xs muted">{item.language} · Quantity {item.quantity}</p></div><div className="flex items-center gap-4"><span>{formatMoney(item.priceMinor * item.quantity)}</span>{item.type !== "physical_book" && order.paymentStatus === "succeeded" && <DownloadButton orderId={order.id} productId={item.productId} />}</div></div>)}</div>
    <dl className="ml-auto mt-6 max-w-sm space-y-3 text-sm"><div className="flex justify-between"><dt className="muted">Subtotal</dt><dd>{formatMoney(order.subtotalMinor)}</dd></div><div className="flex justify-between"><dt className="muted">Shipping</dt><dd>{formatMoney(order.shippingMinor)}</dd></div><div className="flex justify-between border-t border-line pt-4 text-base"><dt>Total</dt><dd>{formatMoney(order.totalMinor)}</dd></div></dl>
    <div className="mt-8 grid gap-6 border-t border-line pt-7 sm:grid-cols-2"><div><h3 className="font-medium">Delivery address</h3><address className="mt-3 text-sm not-italic leading-6 muted">{order.address.fullName}<br />{order.address.line1}{order.address.line2 && <><br />{order.address.line2}</>}<br />{order.address.city}, {order.address.state} {order.address.pincode}<br />{order.address.country}<br />{order.address.phone}</address></div><div><h3 className="font-medium">Payment history</h3><div className="mt-3 border border-line p-4 text-sm"><p className="capitalize">{order.paymentProvider} · {order.paymentStatus}</p><p className="mt-2 text-xs muted">Client-side success callbacks never change payment status.</p></div></div></div>
    <div className="mt-8 flex flex-wrap gap-3 border-t border-line pt-7">
      {order.paymentStatus === "pending" && process.env.NEXT_PUBLIC_ALLOW_EMULATOR_PAYMENT === "true" && <button className="button button-primary" onClick={() => completeTestPayment(order.id)}>Complete emulator payment</button>}
      {canCancel && <button className="button button-secondary" onClick={() => requestOrderAction(order.id, "cancellation")}>{order.status === "payment_pending" ? "Cancel unpaid order" : "Request cancellation"}</button>}
      {canReturn && <button className="button button-secondary" onClick={() => requestOrderAction(order.id, "return")}>Request return</button>}
      {order.cancellationStatus === "requested" && <p className="text-sm muted">Cancellation requested. An administrator will review the order.</p>}{order.returnStatus === "requested" && <p className="text-sm muted">Return requested. An administrator will review the order.</p>}
    </div>
  </section>;
}

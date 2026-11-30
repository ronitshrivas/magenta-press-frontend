"use client";

import Link from "next/link";
import { BookOpen } from "lucide-react";
import { DownloadButton } from "@/components/DownloadButton";
import { useStore } from "@/components/StoreProvider";

export default function LibraryPage() {
  const { orders } = useStore();
  const owned = orders.filter(order => order.paymentStatus === "succeeded").flatMap(order => order.items.filter(item => item.type !== "physical_book").map(item => ({ order, item })));
  return <section><p className="eyebrow muted">Purchased digital editions</p><h2 className="editorial-title mt-3 text-4xl">Digital library</h2><p className="mt-4 max-w-xl text-sm muted">Files are released only after verified payment and an ownership check. Private Storage URLs are never embedded in this page.</p>{owned.length ? <div className="mt-8 border-t border-line">{owned.map(({ order, item }) => <div key={`${order.id}-${item.productId}`} className="flex flex-wrap items-center justify-between gap-4 border-b border-line py-5"><div><p className="font-medium">{item.title}</p><p className="mt-1 text-xs muted">{item.language} · Order {order.id}</p></div><DownloadButton orderId={order.id} productId={item.productId} /></div>)}</div> : <div className="mt-8 border-y border-line py-16 text-center"><BookOpen className="mx-auto muted" /><h3 className="editorial-title mt-4 text-3xl">No digital purchases yet.</h3><p className="mx-auto mt-3 max-w-md text-sm muted">The verified public catalogue currently lists no paid digital products. Browse the collection for available editions.</p><Link href="/shop/books" className="button button-secondary mt-6">Browse books</Link></div>}</section>;
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { DownloadButton } from "@/components/DownloadButton";
import { useStore } from "@/components/StoreProvider";
import { coverUrl } from "@/lib/image-url";

export default function LibraryPage() {
  const { orders } = useStore();
  const owned = orders.filter(order => order.paymentStatus === "succeeded")
    .flatMap(order => order.items.filter(item => item.type !== "physical_book").map(item => ({ order, item })));
  return <section>
    <div className="account-title"><div><p className="eyebrow">Your e-books</p><h2>Digital library</h2></div></div>
    {owned.length ? owned.map(({order,item}) => <div key={order.id + "-" + item.bookId} className="library-row">
      <Image src={coverUrl({...item,id:item.bookId})} width={44} height={66} alt="" />
      <div><h3>{item.title}</h3><small>{item.language} · Order {order.id}</small></div>
      <DownloadButton orderId={order.id} productId={item.bookId} />
    </div>) : <div className="account-empty">
      <BookOpen size={31} /><h3>No digital purchases yet</h3><p>Your purchased e-books will appear here.</p>
      <Link href="/page/e-books" className="button button-secondary">Browse e-books <ArrowRight size={16} /></Link>
    </div>}
  </section>;
}

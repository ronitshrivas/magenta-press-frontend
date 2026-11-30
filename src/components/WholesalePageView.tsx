"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, Building2, Mail, Package, Phone, Truck } from "lucide-react";
import type { ContentPage } from "@/types";

export function WholesalePageView({ page }: { page: ContentPage }) {
  return <article>
    <section className="border-b border-line bg-surface">
      <div className="shell py-12 text-center md:py-16">
        <p className="eyebrow text-action">MagentaPress · Trade & distribution</p>
        <h1 className="editorial-title mx-auto mt-4 max-w-3xl text-5xl md:text-6xl">{page.title}</h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 muted">Stock Sri M’s books in your bookstore, institution or library. English and Hindi editions are distributed across India and the subcontinent through our trade partner.</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/enquiry?topic=Wholesale%20and%20bulk%20orders" className="button button-primary">Discuss a bulk order<ArrowRight size={16} /></Link>
          <a href="https://penguin.co.in" target="_blank" rel="noreferrer" className="button button-secondary">Visit Penguin India<ArrowUpRight size={15} /></a>
        </div>
      </div>
    </section>

    <section className="shell section-space">
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="border border-line bg-paper p-7 md:p-9">
          <Building2 size={26} className="text-action" />
          <p className="eyebrow mt-6 muted">Distribution partner</p>
          <h2 className="editorial-title mt-3 text-3xl md:text-4xl">Penguin Random House India</h2>
          <p className="mt-5 leading-8 muted">We have partnered with Penguin Random House India (PRHPS) for sales and distribution of English and Hindi books by Sri M in India and the subcontinent.</p>
          <a href="https://penguin.co.in" target="_blank" rel="noreferrer" className="mt-6 inline-flex items-center gap-2 text-action underline underline-offset-4">penguin.co.in<ArrowUpRight size={15} /></a>
        </div>
        <div className="border border-line bg-paper p-7 md:p-9">
          <Package size={26} className="text-action" />
          <p className="eyebrow mt-6 muted">Get started</p>
          <h2 className="editorial-title mt-3 text-3xl md:text-4xl">Talk to our trade contact</h2>
          <p className="mt-5 leading-8 muted">Vijesh Kumar handles wholesale and bulk order enquiries and will help you with catalogues, pricing and delivery.</p>
          <div className="mt-6 space-y-3">
            <a href="tel:+919500027372" className="flex min-h-12 items-center gap-3 border border-line px-4 transition-colors hover:border-action hover:text-action"><Phone size={17} /><span className="flex-1">+91 95000 27372</span><ArrowUpRight size={14} /></a>
            <a href="mailto:vkumar2@penguinrandomhouse.in" className="flex min-h-12 items-center gap-3 border border-line px-4 transition-colors hover:border-action hover:text-action"><Mail size={17} /><span className="flex-1 break-all text-sm">vkumar2@penguinrandomhouse.in</span><ArrowUpRight size={14} /></a>
          </div>
        </div>
      </div>

      <div className="mt-10 grid gap-px border border-line bg-line sm:grid-cols-3">
        {[
          { title: "Bookstores & retailers", body: "Trade pricing and reliable restocking for shops of every size." },
          { title: "Institutions & libraries", body: "Curated sets for schools, colleges, satsang centres and public libraries." },
          { title: "Events & gifting", body: "Bulk copies for retreats, corporate gifting and special occasions." },
        ].map(item => <div key={item.title} className="bg-paper p-6">
          <Truck size={20} className="text-action" />
          <h3 className="editorial-title mt-4 text-2xl">{item.title}</h3>
          <p className="mt-3 text-sm leading-7 muted">{item.body}</p>
        </div>)}
      </div>
    </section>
  </article>;
}

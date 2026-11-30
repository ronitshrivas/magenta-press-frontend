"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, Feather, Printer } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import type { ContentPage } from "@/types";

const values = [
  { icon: Feather, title: "Original voices", body: "Writers with unique world views that leave a remarkable impact on minds." },
  { icon: BookOpen, title: "Editorial excellence", body: "Only the best contemporary writings on any given subject are selected for publication." },
  { icon: Printer, title: "Fine production", body: "Detailed attention to printing and production, using the latest technology." },
];

export function AboutPageView({ page }: { page: ContentPage }) {
  const { products } = useStore();
  const paragraphs = page.content.split("\n").filter(Boolean);
  const collage = products.slice(0, 4);

  return <article>
    <section className="border-b border-line">
      <div className="shell grid items-center gap-12 py-12 lg:grid-cols-12 lg:py-16">
        <div className="relative hidden h-[460px] lg:col-span-5 lg:block" aria-hidden="true">
          {collage[0] && <div className="absolute left-0 top-4 w-[46%] rotate-[-4deg] border border-line bg-paper p-3 shadow-[14px_18px_36px_oklch(18%_0.004_80/.18)]">
            <div className="relative aspect-[3/4] bg-surface"><Image src={collage[0].image} alt="" fill sizes="20vw" className="object-contain" /></div>
          </div>}
          {collage[1] && <div className="absolute right-0 top-0 w-[44%] rotate-[3deg] border border-line bg-paper p-3 shadow-[14px_18px_36px_oklch(18%_0.004_80/.18)]">
            <div className="relative aspect-[3/4] bg-surface"><Image src={collage[1].image} alt="" fill sizes="20vw" className="object-contain" /></div>
          </div>}
          {collage[2] && <div className="absolute bottom-0 left-[8%] w-[44%] rotate-[2deg] border border-line bg-paper p-3 shadow-[14px_18px_36px_oklch(18%_0.004_80/.18)]">
            <div className="relative aspect-[3/4] bg-surface"><Image src={collage[2].image} alt="" fill sizes="20vw" className="object-contain" /></div>
          </div>}
          {collage[3] && <div className="absolute bottom-8 right-[4%] w-[42%] rotate-[-3deg] border border-line bg-paper p-3 shadow-[14px_18px_36px_oklch(18%_0.004_80/.18)]">
            <div className="relative aspect-[3/4] bg-surface"><Image src={collage[3].image} alt="" fill sizes="20vw" className="object-contain" /></div>
          </div>}
        </div>
        <div className="lg:col-span-7">
          <p className="eyebrow text-action">MagentaPress</p>
          <h1 className="editorial-title mt-4 text-5xl md:text-6xl">{page.title}</h1>
          <div className="mt-7 max-w-2xl space-y-6 text-lg leading-8">
            {paragraphs.map((paragraph, index) => <p key={index} className={index === 0 ? "" : "muted"}>{paragraph}</p>)}
          </div>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/shop/books" className="button button-primary">Explore the collection<ArrowRight size={16} /></Link>
            <Link href="/page/about-sri-m" className="button button-secondary">About Sri M</Link>
          </div>
        </div>
      </div>
    </section>

    <section className="shell section-space">
      <div className="max-w-2xl">
        <p className="eyebrow muted">What we stand for</p>
        <h2 className="editorial-title mt-3 text-4xl md:text-5xl">Books worth reading. Books worth gifting.</h2>
      </div>
      <div className="mt-10 grid gap-px border border-line bg-line md:grid-cols-3">
        {values.map(value => <div key={value.title} className="bg-paper p-7">
          <value.icon size={24} className="text-action" />
          <h3 className="editorial-title mt-5 text-3xl">{value.title}</h3>
          <p className="mt-4 leading-7 muted">{value.body}</p>
        </div>)}
      </div>
    </section>

    <section className="border-y border-line bg-ink text-paper">
      <div className="shell flex flex-col items-start gap-6 py-12 md:flex-row md:items-center md:justify-between md:py-16">
        <blockquote className="editorial-title max-w-2xl text-3xl leading-tight md:text-4xl">“A unique and alternate way of looking at life is the hallmark of a genius.”</blockquote>
        <Link href="/shop/books" className="button button-secondary shrink-0 border-paper/40 text-paper hover:border-paper hover:bg-paper hover:text-ink">Start reading<ArrowRight size={16} /></Link>
      </div>
    </section>
  </article>;
}

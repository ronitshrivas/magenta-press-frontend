"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, BookOpen, Feather, Play, Printer } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { imageUrl } from "@/lib/image-url";
import type { ContentPage } from "@/types";

const values = [
  { icon: Feather, title: "Original voices", body: "Writers with unique world views that leave a remarkable impact on minds." },
  { icon: BookOpen, title: "Editorial excellence", body: "Only the best contemporary writings on any given subject are selected for publication." },
  { icon: Printer, title: "Fine production", body: "Detailed attention to printing and production, using the latest technology." },
];

function videoSearchUrl(topic: string) {
  const query = `Sri M ${topic.replace(/[–\s]+$/, "")}`;
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}

export function AboutUsPageView({ page, sriMPage }: { page: ContentPage; sriMPage?: ContentPage | null }) {
  const { products, pageOverrides } = useStore();
  const paragraphs = page.content.split("\n").filter(Boolean);
  const collage = products.slice(0, 4);

  const sriM = (sriMPage && pageOverrides[sriMPage.slug]) || sriMPage || null;
  const sriMParagraphs = sriM ? sriM.content.split("\n").filter(Boolean) : [];
  const workIndex = sriMParagraphs.findIndex(text => text.toUpperCase().startsWith("LIFE"));
  const speaksIndex = sriMParagraphs.findIndex(text => text === "Sri M Speaks");
  const bio = sriMParagraphs.slice(1, workIndex > 0 ? workIndex : undefined);
  const workIntro = workIndex >= 0 ? sriMParagraphs[workIndex + 1] : "";
  const workSection = workIndex >= 0 ? sriMParagraphs.slice(workIndex + 2, speaksIndex > 0 ? speaksIndex : undefined) : [];
  const initiatives: { title: string; body: string }[] = [];
  for (let index = 0; index < workSection.length; index += 1) {
    const text = workSection[index];
    if (text.trim().endsWith(":")) {
      initiatives.push({ title: text.replace(/\s*:$/, ""), body: workSection[index + 1] || "" });
      index += 1;
    }
  }
  const topics = speaksIndex >= 0 ? sriMParagraphs.slice(speaksIndex + 1).filter(text => text !== "Watch Video") : [];

  return <article>
    <section className="border-b border-line">
      <div className="shell grid items-center gap-12 py-12 lg:grid-cols-12 lg:py-16">
        <div className="relative hidden h-[460px] lg:col-span-5 lg:block" aria-hidden="true">
          {collage[0] && <div className="absolute left-0 top-4 w-[46%] rotate-[-4deg] border border-line bg-paper p-3 shadow-[14px_18px_36px_oklch(18%_0.004_80/.18)]">
            <div className="relative aspect-[3/4] bg-surface"><Image src={imageUrl(collage[0].image)} alt="" fill sizes="20vw" className="object-contain" /></div>
          </div>}
          {collage[1] && <div className="absolute right-0 top-0 w-[44%] rotate-[3deg] border border-line bg-paper p-3 shadow-[14px_18px_36px_oklch(18%_0.004_80/.18)]">
            <div className="relative aspect-[3/4] bg-surface"><Image src={imageUrl(collage[1].image)} alt="" fill sizes="20vw" className="object-contain" /></div>
          </div>}
          {collage[2] && <div className="absolute bottom-0 left-[8%] w-[44%] rotate-[2deg] border border-line bg-paper p-3 shadow-[14px_18px_36px_oklch(18%_0.004_80/.18)]">
            <div className="relative aspect-[3/4] bg-surface"><Image src={imageUrl(collage[2].image)} alt="" fill sizes="20vw" className="object-contain" /></div>
          </div>}
          {collage[3] && <div className="absolute bottom-8 right-[4%] w-[42%] rotate-[-3deg] border border-line bg-paper p-3 shadow-[14px_18px_36px_oklch(18%_0.004_80/.18)]">
            <div className="relative aspect-[3/4] bg-surface"><Image src={imageUrl(collage[3].image)} alt="" fill sizes="20vw" className="object-contain" /></div>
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
            {sriM && <a href="#about-sri-m" className="button button-secondary">Meet Sri M</a>}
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

    {sriM && <>
      <section id="about-sri-m" className="border-b border-line">
        <div className="shell grid items-start gap-10 py-12 md:grid-cols-12 md:py-16">
          <div className="md:col-span-5 lg:col-span-4">
            <div className="relative aspect-[3/4] overflow-hidden border border-line bg-surface">
              <Image src="/assets/images/sri-m.jpg" alt="Sri M" fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover" />
            </div>
            <p className="mt-4 text-xs uppercase tracking-widest muted">Spiritual guide · Social reformer · Educationist</p>
          </div>
          <div className="md:col-span-7 lg:col-span-8">
            <p className="eyebrow text-action">The author behind the press</p>
            <h2 className="editorial-title mt-4 text-4xl md:text-6xl">About Sri M</h2>
            <p className="mt-6 max-w-2xl text-xl leading-9">{sriMParagraphs[0]}</p>
            <blockquote className="mt-8 border-l-2 border-action pl-6">
              <p className="editorial-title text-3xl leading-tight">“Go to the core. Theories are of no use.”</p>
              <cite className="mt-3 block text-sm not-italic muted">Sri M, on the mystical heart of all religions</cite>
            </blockquote>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/shop/books" className="button button-primary">Explore his books<ArrowRight size={16} /></Link>
              {topics.length > 0 && <a href="#sri-m-speaks" className="button button-secondary"><Play size={15} />Sri M speaks</a>}
            </div>
          </div>
        </div>
      </section>

      <section className="shell section-space">
        <div className="grid items-start gap-10 lg:grid-cols-12">
          <div className="lg:sticky lg:top-28 lg:col-span-4">
            <p className="eyebrow muted">The journey</p>
            <h3 className="editorial-title mt-3 text-4xl md:text-5xl">From a young boy to a living yogi</h3>
            <dl className="mt-8 space-y-4 border-t border-line pt-6">
              {[
                ["1949", "Born in Thiruvananthapuram, Kerala"],
                ["1968", "Leaves for the Himalayas at nineteen"],
                ["1998", "Begins teaching; The Satsang Foundation is born"],
                ["2015", "Walk of Hope, Kanyakumari to Kashmir"],
              ].map(([year, event]) => <div key={year} className="flex gap-4">
                <dt className="w-14 shrink-0 font-editorial text-2xl text-action">{year}</dt>
                <dd className="pt-1 text-sm leading-6 muted">{event}</dd>
              </div>)}
            </dl>
          </div>
          <div className="space-y-6 text-[17px] leading-8 lg:col-span-8">
            {bio.map((paragraph, index) => <p key={index} className={index === 0 ? "first-letter:float-left first-letter:mr-3 first-letter:font-editorial first-letter:text-6xl first-letter:leading-[0.85] first-letter:text-action" : ""}>{paragraph}</p>)}
          </div>
        </div>
      </section>

      {initiatives.length > 0 && <section className="border-y border-line bg-surface">
        <div className="shell section-space">
          <div className="max-w-3xl">
            <p className="eyebrow text-action">Life’s work</p>
            <h3 className="editorial-title mt-3 text-4xl md:text-5xl">A mission in service of humanity</h3>
            {workIntro && <p className="mt-5 text-lg leading-8 muted">{workIntro}</p>}
          </div>
          <div className="mt-10 grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
            {initiatives.map(initiative => <div key={initiative.title} className="bg-paper p-6">
              <h4 className="editorial-title text-2xl">{initiative.title}</h4>
              <p className="mt-4 text-sm leading-7 muted">{initiative.body}</p>
            </div>)}
          </div>
        </div>
      </section>}

      {topics.length > 0 && <section id="sri-m-speaks" className="shell section-space">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div><p className="eyebrow text-action">Sri M speaks</p><h3 className="editorial-title mt-3 text-4xl md:text-5xl">In his own words</h3></div>
          <p className="max-w-sm text-sm muted">Conversations on writing, the spiritual path and his message to the world — watch on YouTube.</p>
        </div>
        <div className="mt-9 divide-y divide-line border-y border-line">
          {topics.map(topic => {
            const cleanTopic = topic.replace(/[–\s]+$/, "");
            return <a key={topic} href={videoSearchUrl(topic)} target="_blank" rel="noreferrer" className="group flex min-h-20 items-center gap-4 py-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center border border-line transition-colors group-hover:border-action group-hover:text-action"><Play size={17} /></span>
              <span className="flex-1 font-editorial text-xl leading-snug md:text-2xl">{cleanTopic}</span>
              <span className="flex shrink-0 items-center gap-2 text-sm text-action">Watch video<ArrowUpRight size={15} className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" /></span>
            </a>;
          })}
        </div>
        <div className="mt-10 flex flex-wrap items-center gap-3 border border-line bg-surface p-6">
          <BookOpen size={22} className="shrink-0 text-action" />
          <p className="flex-1 text-sm leading-7">His memoir <em>Apprenticed to a Himalayan Master</em> and other titles are available in multiple languages and editions.</p>
          <Link href="/shop/books" className="button button-secondary shrink-0">Browse books</Link>
        </div>
      </section>}
    </>}
  </article>;
}

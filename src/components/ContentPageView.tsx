"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { SriMPageView } from "@/components/SriMPageView";
import { AboutUsPageView } from "@/components/AboutUsPageView";
import { EbooksPageView } from "@/components/EbooksPageView";
import { WholesalePageView } from "@/components/WholesalePageView";
import type { ContentPage } from "@/types";

function isHeading(paragraph: string) {
  return /^\d+\.\s+[A-Z]/.test(paragraph) || (paragraph.length < 70 && /^[A-Z0-9\s&'(),.-]+$/.test(paragraph) && /[A-Z]/.test(paragraph));
}

function Paragraph({ text }: { text: string }) {
  const urlMatch = text.match(/https?:\/\/[^\s]+/);
  if (urlMatch) {
    const [url] = urlMatch;
    const parts = text.split(url);
    return <p>{parts[0]}<a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 break-all text-action underline underline-offset-4">{url.replace(/^https?:\/\//, "")}<ArrowUpRight size={14} /></a>{parts[1]}</p>;
  }
  return <p>{text}</p>;
}

export function ContentPageView({ initialPage, sriMPage }: { initialPage: ContentPage; sriMPage?: ContentPage | null }) {
  const { pageOverrides } = useStore();
  const page = pageOverrides[initialPage.slug] || initialPage;

  if (page.slug === "about-sri-m") return <SriMPageView page={page} />;
  if (page.slug === "about") return <AboutUsPageView page={page} sriMPage={sriMPage} />;
  if (page.slug === "e-books") return <EbooksPageView page={page} />;
  if (page.slug === "wholesale-bulk-orders") return <WholesalePageView page={page} />;

  const paragraphs = page.content.split("\n").filter(Boolean);
  return <article>
    <header className="border-b border-line bg-surface">
      <div className="shell py-12 text-center md:py-16">
        <p className="eyebrow text-action">MagentaPress</p>
        <h1 className="editorial-title mx-auto mt-4 max-w-3xl text-5xl md:text-6xl">{page.title}</h1>
        {page.shortDescription && <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 muted">{page.shortDescription}</p>}
      </div>
    </header>
    <div className="shell section-space">
      <div className="mx-auto max-w-3xl">
        <div className="space-y-6 text-[17px] leading-8">
          {paragraphs.length ? paragraphs.map((paragraph, index) => isHeading(paragraph)
            ? <h2 key={index} className="editorial-title pt-6 text-3xl">{paragraph}</h2>
            : <Paragraph key={index} text={paragraph} />)
            : <p className="muted">No additional public content was available for this page.</p>}
        </div>
        {page.slug === "contact-us" && <div className="mt-12 border-t border-line pt-8"><h2 className="editorial-title text-3xl">Write to the press</h2><p className="mt-3 muted">For book orders, distribution, editorial enquiries or help with an existing order.</p><Link href="/enquiry" className="button button-primary mt-5">Open enquiry form</Link></div>}
        <p className="mt-14 border-t border-line pt-5 text-center text-xs muted">Migrated from the verified public MagentaPress page. <a href={page.sourceUrl} target="_blank" rel="noreferrer" className="underline">View source</a></p>
      </div>
    </div>
  </article>;
}

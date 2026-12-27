"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { SriMPageView } from "@/components/SriMPageView";
import { AboutUsPageView } from "@/components/AboutUsPageView";
import { EbooksPageView } from "@/components/EbooksPageView";
import { WholesalePageView } from "@/components/WholesalePageView";
import type { ContentPage } from "@/types";

function headingLevel(paragraph: string): 0 | 2 | 3 {
  if (/^\d+\.\s+[A-Z]/.test(paragraph) || (paragraph.length < 70 && /^[A-Z0-9\s&'(),.-]+$/.test(paragraph) && /[A-Z]/.test(paragraph))) return 2;
  if ([
    "The types of information we collect",
    "Information voluntarily provided by you",
    "Third-party information provided to us",
    "Automatic Data Collection",
    "When and With Whom We May Share Your Information",
    "Modification of your choices and preferences",
    "Refund Ratio",
    "Security",
  ].includes(paragraph)) return 2;
  if (paragraph.length < 90 && paragraph.endsWith(":")) return 3;
  return 0;
}

function headingId(text: string, index: number) {
  const slug = text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `policy-${slug || "section"}-${index}`;
}

function cleanParagraphs(content: string, dedupe: boolean, slug: string) {
  const paragraphs = content.split(/\r?\n+/).map(paragraph => paragraph.trim()).filter(Boolean);
  if (!dedupe) return paragraphs;
  if (slug === "terms-conditions" && /^HIMA COMMUNICATIONS TERMS OF TRADE$/i.test(paragraphs[0] || "")) paragraphs.shift();
  const seen = new Set<string>();
  return paragraphs.filter(paragraph => {
    const key = paragraph.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function Paragraph({ text }: { text: string }) {
  const emailMatch = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  if (emailMatch) {
    const email = emailMatch[0];
    const parts = text.split(email);
    return <p>{parts[0]}<a href={`mailto:${email}`} className="text-action underline underline-offset-4">{email}</a>{parts[1]}</p>;
  }
  const phoneMatch = text.match(/^(Contact|Phone|Telephone)\s*:\s*(.+)$/i);
  if (phoneMatch) {
    const phone = phoneMatch[2];
    const digits = phone.replace(/\D/g, "");
    const dial = digits.startsWith("91") ? `+${digits}` : `+91${digits}`;
    return <p>{phoneMatch[1]}: <a href={`tel:${dial}`} className="text-action underline underline-offset-4">{phone}</a></p>;
  }
  const urlMatch = text.match(/https?:\/\/[^\s]+/);
  if (urlMatch) {
    const [url] = urlMatch;
    const parts = text.split(url);
    return <p>{parts[0]}<a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 break-all text-action underline underline-offset-4">{url.replace(/^https?:\/\//, "")}<ArrowUpRight size={14} /></a>{parts[1]}</p>;
  }
  return <p>{text}</p>;
}

export function ContentPageView({ initialPage }: { initialPage: ContentPage }) {
  const { pageOverrides } = useStore();
  const page = pageOverrides[initialPage.slug] || initialPage;

  if (page.slug === "about-sri-m") return <SriMPageView page={page} />;
  if (page.slug === "about") return <AboutUsPageView page={page} />;
  if (page.slug === "e-books") return <EbooksPageView page={page} />;
  if (page.slug === "wholesale-bulk-orders") return <WholesalePageView page={page} />;

  const informationSlugs = ["contact-us", "shipping-and-delivery-policy", "refund-cancellation-policy", "privacy-policy", "terms-conditions"];
  const isInformationPage = informationSlugs.includes(page.slug);
  const paragraphs = cleanParagraphs(page.content, isInformationPage, page.slug);
  const sections = paragraphs.map((text, index) => ({ text, id: headingId(text, index), level: headingLevel(text) }));
  const headings = sections.filter(section => section.level === 2);
  const introductions: Record<string, string> = {
    "contact-us": "For help with book orders, publications, and general enquiries.",
    "shipping-and-delivery-policy": "Delivery coverage, dispatch information, and estimated arrival times.",
    "refund-cancellation-policy": "Information about cancellations, returns, replacements, and refunds.",
    "privacy-policy": "How information is handled when you use this website.",
    "terms-conditions": "The terms that apply when you use this website and place an order.",
  };
  const introduction = introductions[page.slug] || page.shortDescription?.trim();
  return <article>
    <header className="border-b border-line bg-surface">
      <div className="shell grid gap-6 py-10 sm:py-14 lg:grid-cols-[minmax(0,1fr)_minmax(260px,0.58fr)] lg:items-end lg:gap-14 lg:py-20">
        <div>
          <p className="eyebrow text-action">{page.slug === "contact-us" ? "Customer care" : "Information & policies"}</p>
          <h1 className="type-page-title mt-3 max-w-3xl">{page.title}</h1>
        </div>
        {introduction && <p className="max-w-xl border-l-2 border-action/30 pl-5 text-base leading-7 muted sm:text-lg sm:leading-8">{introduction}</p>}
      </div>
    </header>
    <main className="shell grid gap-8 py-10 sm:py-14 lg:grid-cols-[210px_minmax(0,1fr)] lg:gap-14 lg:py-16">
      <aside className="h-fit lg:sticky lg:top-28">
        {page.slug === "contact-us" ? (
          <div className="border border-line bg-surface p-5 sm:p-6">
            <p className="eyebrow text-action">Need more help?</p>
            <h2 className="editorial-title mt-3 text-2xl">Talk to our team</h2>
            <p className="mt-2 text-sm leading-6 muted">Send us your question and we’ll get back to you.</p>
            <Link href="/enquiry" className="button button-primary mt-5 w-full">Open enquiry form</Link>
          </div>
        ) : headings.length > 0 ? (
          <nav aria-label="On this page" className="hidden border-l border-line pl-4 lg:block">
            <p className="eyebrow muted">On this page</p>
            <ul className="mt-4 space-y-3">
              {headings.map(section => <li key={section.id}><a href={`#${section.id}`} className="text-sm leading-5 muted transition-colors hover:text-action">{section.text}</a></li>)}
            </ul>
          </nav>
        ) : null}
      </aside>
      <div className="min-w-0">
        <article className="max-w-4xl border border-line bg-paper px-5 py-7 sm:px-9 sm:py-10 lg:px-14 lg:py-14">
          <div className="max-w-[76ch] space-y-5 text-[15px] leading-7 text-ink sm:space-y-6 sm:text-base sm:leading-8">
            {sections.length ? sections.map(section => section.level === 2
              ? <h2 key={section.id} id={section.id} className="type-book-title scroll-mt-28 border-b border-line pb-3 pt-5 first:pt-0">{section.text}</h2>
              : section.level === 3
                ? <h3 key={section.id} className="pt-2 text-sm font-semibold tracking-wide text-ink sm:text-base">{section.text.replace(/:$/, "")}</h3>
                : <Paragraph key={section.id} text={section.text} />)
              : <p className="muted">No additional public content was available for this page.</p>}
          </div>
        </article>
      </div>
    </main>
  </article>;
}

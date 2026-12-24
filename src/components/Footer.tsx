"use client";

import Link from "next/link";
import { ArrowUpRight, Camera, CirclePlay, Mail, Phone, UsersRound } from "lucide-react";
import { type FormEvent, useId, useState } from "react";
import { useStore } from "@/components/StoreProvider";
import { BookLoader } from "@/components/BookLoader";

const footerGroups = [
  {
    title: "Explore",
    links: [
      { label: "Books", href: "/shop/books" },
      { label: "E-books", href: "/page/e-books" },
      { label: "Bookstores", href: "/bookstores" },
      { label: "Bulk orders", href: "/page/wholesale-bulk-orders" },
    ],
  },
  {
    title: "The press",
    links: [
      { label: "About us", href: "/page/about" },
      { label: "About Sri M", href: "/page/about-sri-m" },
      { label: "News", href: "/news" },
      { label: "Enquiry", href: "/enquiry" },
    ],
  },
  {
    title: "Help",
    links: [
      { label: "Contact", href: "/page/contact-us" },
      { label: "Shipping & delivery", href: "/page/shipping-and-delivery-policy" },
      { label: "Returns & cancellations", href: "/page/refund-cancellation-policy" },
      { label: "Privacy", href: "/page/privacy-policy" },
      { label: "Terms", href: "/page/terms-conditions" },
    ],
  },
] as const;

const socialLinks = [
  { label: "Facebook", href: "https://www.facebook.com/magentapress.in", Icon: UsersRound },
  { label: "Instagram", href: "https://www.instagram.com/magentapresspublication", Icon: Camera },
  { label: "YouTube", href: "https://youtube.com/c/TheSatsangFoundation", Icon: CirclePlay },
];

const focusStyle =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#8D2450]";

const textLinkStyle =
  "transition-colors hover:text-[#8D2450] hover:underline hover:underline-offset-4 " + focusStyle;

export function Footer() {
  const { subscribe, notify } = useStore();
  const emailId = useId();
  const newsletterId = useId();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || !email.trim()) return;

    setBusy(true);
    try {
      await subscribe(email.trim());
      setEmail("");
    } catch (error) {
      notify(
        error instanceof Error
          ? error.message
          : "Newsletter signup failed. Please try again.",
        "error"
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <footer className="border-t border-[#D8D0C0] bg-[#F2EDE1] text-[#242019]">
      <div className="shell">
        {/* Newsletter and navigation */}
        <div className="grid gap-10 py-10 sm:py-12 lg:grid-cols-12 lg:gap-12 lg:py-16">
          <section className="min-w-0 lg:col-span-5" aria-labelledby={newsletterId}>
            <div className="mb-4 flex items-center gap-3 text-[#8D2450]">
              <Mail size={22} strokeWidth={1.6} aria-hidden="true" />
              <p className="text-[11px] font-semibold uppercase tracking-[0.15em] sm:text-xs">
                The MagentaPress letter
              </p>
            </div>

            <h2
              id={newsletterId}
              className="editorial-title max-w-xl text-[clamp(1.875rem,3vw,2.75rem)] leading-[1.15]"
            >
              New books, new translations, considered voices.
            </h2>

            <form
              onSubmit={submit}
              aria-label="Newsletter subscription"
              aria-busy={busy}
              className="mt-6 flex w-full max-w-xl flex-col gap-2.5 sm:flex-row sm:gap-0"
            >
              <label htmlFor={emailId} className="sr-only">Email address</label>
              <input
                id={emailId}
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Your email address"
                disabled={busy}
                className="min-h-12 w-full min-w-0 flex-1 rounded-[4px] border border-[#A99B8B] bg-transparent px-4 text-base text-[#242019] placeholder:text-[#6C6258] focus:z-10 focus:border-[#8D2450] focus:outline focus:outline-2 focus:outline-[#8D2450] sm:rounded-r-none sm:text-sm"
              />
              <button
                type="submit"
                disabled={busy}
                className={`flex min-h-12 shrink-0 items-center justify-center gap-2.5 rounded-[4px] bg-[#8D2450] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#701B3F] disabled:cursor-wait disabled:opacity-70 sm:rounded-l-none ${focusStyle}`}
              >
                {busy ? (
                  <>
                    <BookLoader size="sm" label="Subscribing" />
                    Subscribing…
                  </>
                ) : (
                  <>
                    Subscribe
                    <ArrowUpRight size={17} strokeWidth={1.7} aria-hidden="true" />
                  </>
                )}
              </button>
            </form>
          </section>

          <nav
            aria-label="Footer navigation"
            className="grid min-w-0 grid-cols-2 gap-x-6 gap-y-7 border-t border-[#C8BDAD] pt-8 sm:gap-x-8 lg:col-span-7 lg:grid-cols-3 lg:gap-x-7 lg:border-t-0 lg:pt-0"
          >
            {footerGroups.map((group, index) => (
              <section
                key={group.title}
                className={index === 2 ? "col-span-2 lg:col-span-1" : "min-w-0"}
                aria-label={group.title}
              >
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-[0.15em] text-[#8D2450] lg:mb-4">
                  {group.title}
                </h3>
                <ul className={index === 2 ? "grid grid-cols-2 gap-x-6 lg:block" : ""}>
                  {group.links.map((link) => (
                    <li key={link.href} className="min-w-0">
                      <Link
                        href={link.href}
                        className={`flex min-h-11 w-fit items-center py-2 text-sm leading-relaxed lg:min-h-10 lg:text-[15px] ${textLinkStyle}`}
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </nav>
        </div>

        {/* Contact and social media */}
        <div className="flex flex-col gap-6 border-t border-[#C8BDAD] py-7 lg:flex-row lg:items-center lg:justify-between">
          <address className="flex min-w-0 flex-col gap-3 text-sm not-italic">
            <a href="mailto:info@magentapress.in" className={`flex w-fit max-w-full items-center gap-3 py-1 ${textLinkStyle}`}>
              <Mail size={19} strokeWidth={1.6} className="shrink-0 text-[#8D2450]" aria-hidden="true" />
              <span className="break-all sm:break-normal">info@magentapress.in</span>
            </a>

            <div className="flex items-start gap-3">
              <Phone size={19} strokeWidth={1.6} className="mt-1 shrink-0 text-[#8D2450]" aria-hidden="true" />
              <div className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-center">
                <span>Sales &amp; advice:</span>
                <a href="tel:+916363083590" className={textLinkStyle}>+91 63630 83590</a>
                <span className="hidden text-[#827668] sm:inline" aria-hidden="true">·</span>
                <a href="tel:+919343071537" className={textLinkStyle}>+91 93430 71537</a>
              </div>
            </div>
          </address>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 lg:gap-x-7" aria-label="Social media">
            {socialLinks.map(({ label, href, Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className={`flex min-h-11 items-center gap-2 text-[13px] sm:text-sm ${textLinkStyle}`}
              >
                <Icon size={19} strokeWidth={1.6} className="shrink-0 text-[#8D2450]" aria-hidden="true" />
                <span>{label}</span>
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            ))}
          </div>
        </div>

        {/* Brand and copyright */}
        <div className="flex flex-col gap-3 border-t border-[#C8BDAD] py-6 sm:flex-row sm:items-center sm:justify-between">
          <Link href="/" className={`editorial-title w-fit text-xl tracking-[0.08em] text-[#8D2450] sm:text-2xl ${focusStyle}`}>
            MAGENTA PRESS
          </Link>
          <p className="text-xs text-[#62594F] sm:text-sm">
            © {new Date().getFullYear()} MagentaPress
          </p>
        </div>
      </div>
    </footer>
  );
}

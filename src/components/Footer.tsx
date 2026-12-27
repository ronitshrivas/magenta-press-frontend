"use client";

import { PressBrand } from "./Header";
import Link from "next/link";
import { ArrowUp, Camera, CirclePlay, Mail, Phone, UsersRound } from "lucide-react";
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

  return <div className="press">
    <footer><div className="wrap">
      <div className="feet">
        <div className="letter">
          <p className="cap"><Mail size={17} />The Magenta Press letter</p>
          <h2 id={newsletterId}>New books, translations<br />and stories from the press.</h2>
          <form id="newsletter" onSubmit={submit} aria-labelledby={newsletterId}>
            <input id={emailId} type="email" autoComplete="email" placeholder="Your email address" aria-label="Newsletter email address" required value={email} onChange={event => setEmail(event.target.value)} />
            <button type="submit" disabled={busy} className="btn primary">{busy ? <BookLoader size="sm" label="Subscribing" /> : "Subscribe"}</button>
          </form>
        </div>
        {footerGroups.map(group => <div key={group.title}>
          <p className="cap">{group.title}</p>
          {group.links.map(item => <Link key={item.href} href={item.href}>{item.label}</Link>)}
        </div>)}
      </div>
      <div className="spread last">
        <div className="contact">
          <a href="mailto:info@magentapress.in"><Mail size={16} /> info@magentapress.in</a>
          <div className="row"><Phone size={16} /><a href="tel:+916363083590">+91 63630 83590</a><a href="tel:+919343071537">+91 93430 71537</a></div>
        </div>
        <div className="row">
          {socialLinks.map(({ label, href, Icon }) => <a key={label} href={href} aria-label={label} className="link"><Icon size={18} /></a>)}
          <button className="btn small" onClick={() => window.scrollTo({top:0,behavior:"smooth"})}><ArrowUp size={16} />Back to top</button>
        </div>
      </div>
      <div className="spread last"><PressBrand /><small>&copy; {new Date().getFullYear()} Magenta Press</small></div>
    </div></footer>
  </div>;
}

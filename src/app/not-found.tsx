import Link from "next/link";
import { ArrowLeft, Search } from "lucide-react";

export default function NotFound() {
  return <div className="narrow-shell section-space text-center">
    <p className="eyebrow">404 · Page not found</p>
    <h1 className="editorial-title mt-5 text-5xl md:text-7xl">This page has left the shelf.</h1>
    <p className="mx-auto mt-6 max-w-lg muted">The address may have changed, or the publication may no longer be available.</p>
    <div className="mt-8 flex flex-wrap justify-center gap-3"><Link href="/" className="button button-secondary"><ArrowLeft size={16} />Home</Link><Link href="/search" className="button button-primary"><Search size={16} />Search the collection</Link></div>
  </div>;
}

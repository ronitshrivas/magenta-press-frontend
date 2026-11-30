"use client";

import { RotateCcw } from "lucide-react";
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) { return <div className="narrow-shell section-space text-center"><p className="eyebrow text-action">Something went wrong</p><h1 className="editorial-title mt-4 text-5xl">This page could not be prepared.</h1><p className="mt-5 muted">No order or payment should be retried automatically. Reload the content, or return later.</p><button className="button button-primary mt-7" onClick={reset}><RotateCcw size={15} />Try again</button></div>; }

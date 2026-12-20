"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Heart, MessageCircle, X } from "lucide-react";
import { useStore } from "@/components/StoreProvider";

export function NewsEngagementNotice({ compact = false, nextPath }: { compact?: boolean; nextPath?: string }) {
  const { user } = useStore();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  return <section className={compact ? "min-w-0" : "mt-10 border-y border-line py-6"} aria-label="Story discussion">
    <div className={`flex flex-wrap items-center gap-2 ${compact ? "justify-around border-t border-line pt-3" : "gap-3"}`}>
      <button type="button" className={`button button-secondary ${compact ? "min-h-10 flex-1 justify-center border-0 px-2 text-xs" : ""}`} disabled={Boolean(user)} onClick={() => setOpen(true)}><Heart size={16} />Like</button>
      <button type="button" className={`button button-secondary ${compact ? "min-h-10 flex-1 justify-center border-0 px-2 text-xs" : ""}`} disabled={Boolean(user)} onClick={() => setOpen(true)}><MessageCircle size={16} />Comment</button>
      <p className={compact ? "basis-full px-2 pb-1 text-center text-[10px] muted" : "basis-full text-xs muted"}>{user ? "News likes and comments are not supported by the backend yet." : "Sign in to join the conversation."}</p>
    </div>
    {!user && open && <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/55 p-5" role="presentation" onClick={event => { if (event.target === event.currentTarget) setOpen(false); }}>
      <div role="dialog" aria-modal="true" aria-labelledby="news-login-title" className="relative w-full max-w-md border border-line bg-paper p-7 shadow-2xl">
        <button type="button" aria-label="Close" className="absolute right-3 top-3 grid h-10 w-10 place-items-center" onClick={() => setOpen(false)}><X size={18} /></button>
        <p className="eyebrow text-action">Join the conversation</p><h2 id="news-login-title" className="editorial-title mt-3 text-3xl">Please log in first.</h2>
        <p className="mt-3 text-sm leading-6 muted">Sign in to like or comment on stories. The news interaction API is not available yet, so these actions will become active when the backend supports them.</p>
        <Link className="button button-primary mt-6" href={`/login?next=${encodeURIComponent(nextPath || pathname || "/news")}`}>Log in</Link>
      </div>
    </div>}
  </section>;
}

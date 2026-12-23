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

  return (
    <section
      className={compact ? "min-w-0" : "flex flex-wrap items-center justify-between gap-4 border-y border-line py-4"}
      aria-label="Story discussion"
    >
      <div className={`flex flex-wrap items-center gap-2 ${compact ? "justify-around border-t border-line pt-3" : ""}`}>
        <button
          type="button"
          className={`inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-paper px-3.5 text-xs font-medium text-ink transition-colors hover:border-action hover:text-action disabled:hover:border-line disabled:hover:text-ink ${compact ? "flex-1 justify-center border-0" : ""}`}
          disabled={Boolean(user)}
          onClick={() => setOpen(true)}
        >
          <Heart size={14} />
          <span>Like</span>
        </button>
        <button
          type="button"
          className={`inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-paper px-3.5 text-xs font-medium text-ink transition-colors hover:border-action hover:text-action disabled:hover:border-line disabled:hover:text-ink ${compact ? "flex-1 justify-center border-0" : ""}`}
          disabled={Boolean(user)}
          onClick={() => setOpen(true)}
        >
          <MessageCircle size={14} />
          <span>Comment</span>
        </button>
      </div>
      <p className={compact ? "mt-1.5 px-2 text-center text-[10px] muted" : "text-xs muted"}>
        {user ? "Likes and comments are coming soon." : "Sign in to join the conversation."}
      </p>

      {!user && open && (
        <div
          className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/50 p-5 backdrop-blur-[2px]"
          role="presentation"
          onClick={event => { if (event.target === event.currentTarget) setOpen(false); }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="news-login-title"
            className="relative w-full max-w-md rounded-[4px] border border-line bg-paper p-7 shadow-2xl"
          >
            <button
              type="button"
              aria-label="Close"
              className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full text-muted transition-colors hover:bg-surface hover:text-ink"
              onClick={() => setOpen(false)}
            >
              <X size={16} />
            </button>
            <p className="eyebrow text-[10px] text-action">Reader community</p>
            <h2 id="news-login-title" className="editorial-title mt-2.5 text-3xl">Sign in to continue</h2>
            <p className="mt-3 text-sm leading-6 muted">
              Log in to your MagentaPress account to like or comment on stories. Reader discussions will activate as soon as they are enabled.
            </p>
            <div className="mt-6 flex items-center gap-3">
              <Link className="button button-primary" href={`/login?next=${encodeURIComponent(nextPath || pathname || "/news")}`}>
                Sign in
              </Link>
              <button type="button" className="button button-secondary" onClick={() => setOpen(false)}>
                Not now
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

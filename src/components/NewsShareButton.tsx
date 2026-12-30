"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";
import { shareWithImage } from "@/lib/share";

export function NewsShareButton({
  title,
  text,
  image,
  url,
  variant = "button",
}: {
  title: string;
  text?: string;
  image?: string | null;
  url?: string;
  variant?: "button" | "subtle";
}) {
  const [copied, setCopied] = useState(false);

  const share = async () => {
    const result = await shareWithImage({ title, text, image, url });
    if (result === "copied") {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  if (variant === "subtle") {
    return (
      <button
        type="button"
        onClick={() => void share()}
        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-paper px-3.5 text-xs font-medium text-ink transition-colors hover:border-ink hover:bg-surface"
        aria-label={copied ? "Link copied" : "Share story"}
      >
        {copied ? <Check size={14} className="text-action" /> : <Share2 size={14} />}
        <span>{copied ? "Copied" : "Share"}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-paper px-4 text-xs font-medium text-ink transition-colors hover:border-ink hover:bg-surface"
      onClick={() => void share()}
    >
      {copied ? <Check size={14} className="text-action" /> : <Share2 size={14} />}
      <span>{copied ? "Link copied" : "Share story"}</span>
    </button>
  );
}

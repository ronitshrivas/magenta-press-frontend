"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";

export function NewsShareButton({ title, url }: { title: string; url?: string }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const shareUrl = url ? new URL(url, window.location.origin).toString() : window.location.href;
    try {
      if (navigator.share) await navigator.share({ title, url: shareUrl });
      else {
        await navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      }
    } catch { /* The reader dismissed the native share sheet. */ }
  };
  return <button type="button" className="button button-secondary" onClick={() => void share()}>{copied ? <Check size={16} /> : <Share2 size={16} />}{copied ? "Link copied" : "Share story"}</button>;
}

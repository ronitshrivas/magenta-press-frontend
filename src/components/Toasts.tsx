"use client";

import { CheckCircle2, CircleAlert, Info, X } from "lucide-react";
import { useStore } from "@/components/StoreProvider";

export function Toasts() {
  const { notices, dismissNotice } = useStore();
  return <div className="fixed bottom-5 right-4 z-[60] grid w-[min(380px,calc(100vw-32px))] gap-2" aria-live="polite">
    {notices.map(notice => <div key={notice.id} className="flex items-start gap-3 border border-line bg-paper p-4 text-sm shadow-sm">
      {notice.tone === "success" ? <CheckCircle2 size={18} aria-hidden /> : notice.tone === "error" ? <CircleAlert size={18} aria-hidden /> : <Info size={18} aria-hidden />}
      <p className="flex-1">{notice.message}</p>
      <button className="icon-button -m-3 !h-11 !w-11" onClick={() => dismissNotice(notice.id)} aria-label="Dismiss notification"><X size={16} /></button>
    </div>)}
  </div>;
}

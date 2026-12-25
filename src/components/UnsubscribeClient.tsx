"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { BookLoader } from "@/components/BookLoader";

export default function UnsubscribeClient() {
  const token = useSearchParams().get("token") || "";
  const [state, setState] = useState<"loading" | "done" | "error" | "missing">(token ? "loading" : "missing");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!token) return;
    let active = true;
    api.get(`newsletter/unsubscribe?token=${encodeURIComponent(token)}`)
      .then(() => { if (active) setState("done"); })
      .catch(err => {
        if (!active) return;
        setState("error");
        setMessage(err instanceof ApiError ? err.message : "The unsubscribe link may be invalid or already used.");
      });
    return () => { active = false; };
  }, [token]);

  return (
    <main className="narrow-shell section-space">
      <div className="border border-line bg-paper p-7 text-center sm:p-10">
        <p className="eyebrow text-action">The MagentaPress letter</p>
        <h1 className="type-page-title mt-3">Newsletter preferences</h1>

        {state === "loading" && (
          <div className="flex items-center justify-center gap-3 py-10 text-sm muted">
            <BookLoader size="sm" label="Unsubscribing" />
            Updating your subscription…
          </div>
        )}

        {state === "done" && (
          <div className="mt-6 space-y-4" role="status">
            <CheckCircle2 size={28} className="mx-auto text-[var(--success)]" />
            <p className="type-body muted">You have been unsubscribed from MagentaPress email updates.</p>
          </div>
        )}

        {state === "missing" && (
          <p className="type-body mt-5 muted">Open the full unsubscribe link included at the bottom of a MagentaPress email.</p>
        )}

        {state === "error" && (
          <div className="mt-6 flex flex-col items-center gap-3" role="alert">
            <AlertCircle size={24} className="text-[var(--error)]" />
            <p className="type-body muted">{message}</p>
          </div>
        )}

        <Link href="/" className="button button-secondary mt-8">Return home</Link>
      </div>
    </main>
  );
}

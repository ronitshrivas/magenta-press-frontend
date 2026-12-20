"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { api } from "@/lib/api";
import { BookLoader } from "@/components/BookLoader";

export function DownloadButton({ orderId, productId }: { orderId: string; productId: string }) {
  const { notify } = useStore();
  const [busy, setBusy] = useState(false);
  const download = async () => {
    setBusy(true);
    try {
      // Mint a single-use ticket, then redeem it through the proxy so the Bearer token
      // (httpOnly cookie) is attached without exposing it to the page.
      const ticket = await api.post<{ url: string; expiresInSeconds: number }>(`downloads/${encodeURIComponent(orderId)}/${encodeURIComponent(productId)}`);
      const response = await fetch(`/api/b${ticket.url.replace(/^\/api/, "")}`, { headers: { "x-mp-client": "mp-web" }, credentials: "same-origin" });
      if (!response.ok) {
        const body = await response.json().catch(() => null) as { detail?: string } | null;
        throw new Error(body?.detail || "Download authorization failed");
      }
      const contentType = response.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        const stub = await response.json() as { storagePath?: string; fileName?: string };
        notify(stub.fileName ? `${stub.fileName} is authorized. File storage is being provisioned by the press.` : "Download authorized; file storage is being provisioned.", "info");
        return;
      }
      const blob = await response.blob();
      const disposition = response.headers.get("content-disposition") || "";
      const fileName = /filename="?([^";]+)"?/.exec(disposition)?.[1] || `${productId}.bin`;
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = fileName;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Download failed", "error");
    } finally {
      setBusy(false);
    }
  };
  return <button className="button button-secondary" onClick={() => void download()} disabled={busy}>{busy ? <BookLoader size="sm" label="Authorizing download" /> : <Download size={15} />}{busy ? "Authorizing…" : "Get secure download"}</button>;
}

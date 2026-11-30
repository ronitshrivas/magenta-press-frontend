"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { getClientFirebase } from "@/lib/firebase/client";
import { useStore } from "@/components/StoreProvider";

export function DownloadButton({ orderId, productId }: { orderId: string; productId: string }) {
  const { notify } = useStore(); const [busy, setBusy] = useState(false);
  const download = async () => { setBusy(true); try { const firebase = getClientFirebase(); const token = await firebase?.auth.currentUser?.getIdToken(); if (!token) throw new Error("Secure downloads require Firebase sign-in."); const response = await fetch(`/api/downloads/${orderId}/${productId}`, { method: "POST", headers: { Authorization: `Bearer ${token}` } }); const body = await response.json(); if (!response.ok) throw new Error(body.error || "Download authorization failed"); window.location.assign(body.url); } catch (error) { notify(error instanceof Error ? error.message : "Download failed", "error"); } finally { setBusy(false); } };
  return <button className="button button-secondary" onClick={() => void download()} disabled={busy}><Download size={15} />{busy ? "Authorizing…" : "Get secure download"}</button>;
}

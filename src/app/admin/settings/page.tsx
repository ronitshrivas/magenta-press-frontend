"use client";

import { useState } from "react";
import { Save } from "lucide-react";
import { useStore } from "@/components/StoreProvider";

export default function AdminSettings() {
  const { shipping, saveShipping, notify } = useStore();
  const [baseRate, setBaseRate] = useState((shipping.baseRateMinor / 100).toString());
  const [threshold, setThreshold] = useState(shipping.freeShippingThresholdMinor === null ? "" : String(shipping.freeShippingThresholdMinor / 100));
  const [estimate, setEstimate] = useState(shipping.deliveryEstimate);
  const [pincodes, setPincodes] = useState(shipping.serviceablePincodes.join("\n"));
  const [previewPins, setPreviewPins] = useState(shipping.previewAcceptAnySixDigitPin);
  const save = async () => { const rate = Number(baseRate); const free = threshold ? Number(threshold) : null; if (rate < 0 || (free !== null && free <= 0)) { notify("Enter valid non-negative shipping amounts.", "error"); return; } try { await saveShipping({ baseRateMinor: Math.round(rate * 100), freeShippingThresholdMinor: free === null ? null : Math.round(free * 100), serviceablePincodes: [...new Set(pincodes.split(/\s+/).filter(pin => /^\d{6}$/.test(pin)))], deliveryEstimate: estimate, previewAcceptAnySixDigitPin: previewPins }); } catch (error) { notify(error instanceof Error ? error.message : "Settings save failed", "error"); } };
  return (
    <div className="space-y-5">
      <div>
        <p className="a-eyebrow">Store configuration</p>
        <h2 className="a-title mt-1 text-2xl">Shipping & settings</h2>
      </div>

      <div className="a-card max-w-2xl p-5 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <label><span className="a-label">Base shipping rate (INR)</span><input className="a-input" type="number" min="0" step="0.01" value={baseRate} onChange={event => setBaseRate(event.target.value)} /></label>
          <label><span className="a-label">Free shipping from (optional)</span><input className="a-input" type="number" min="0" step="0.01" value={threshold} onChange={event => setThreshold(event.target.value)} placeholder="No threshold" /></label>
        </div>
        <label className="mt-4 block"><span className="a-label">Delivery estimate</span><input className="a-input" value={estimate} onChange={event => setEstimate(event.target.value)} /></label>
        <label className="mt-4 block"><span className="a-label">Serviceable PIN codes (one per line; blank uses the accept-any-PIN flag)</span><textarea className="a-input min-h-32 font-mono" value={pincodes} onChange={event => setPincodes(event.target.value)} /></label>
        <label className="mt-4 flex items-center gap-2.5 text-[13px] text-slate-700 dark:text-slate-300">
          <input type="checkbox" checked={previewPins} onChange={event => setPreviewPins(event.target.checked)} />
          Accept any syntactically valid six-digit PIN (useful before go-live)
        </label>
        <div className="a-note mt-4">Checkout reads shipping settings again on the server. Client totals, free-shipping thresholds and serviceability are never authoritative.</div>
        <button className="a-btn a-btn-rose mt-5" onClick={() => void save()}><Save size={15} />Save shipping settings</button>
      </div>

      <div>
        <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">Operational status</h3>
        <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200 dark:border-slate-800 dark:bg-slate-800 sm:grid-cols-2 xl:grid-cols-4">
          <div className="bg-white p-5 dark:bg-slate-900"><dt className="text-xs text-slate-500 dark:text-slate-400">Backend</dt><dd className="mt-2 text-[13px] font-medium text-slate-900 dark:text-slate-100">MagentaPress API (.NET)</dd></div>
          <div className="bg-white p-5 dark:bg-slate-900"><dt className="text-xs text-slate-500 dark:text-slate-400">Payment provider</dt><dd className="mt-2 text-[13px] font-medium text-slate-900 dark:text-slate-100">Configured server-side</dd></div>
          <div className="bg-white p-5 dark:bg-slate-900"><dt className="text-xs text-slate-500 dark:text-slate-400">Deployment</dt><dd className="mt-2 text-[13px] font-medium text-slate-900 dark:text-slate-100">Not published</dd></div>
          <div className="bg-white p-5 dark:bg-slate-900"><dt className="text-xs text-slate-500 dark:text-slate-400">Audit history</dt><dd className="mt-2 text-[13px] font-medium text-slate-900 dark:text-slate-100">Append-only audit log on privileged mutations</dd></div>
        </dl>
      </div>
    </div>
  );
}

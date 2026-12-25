"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Plus, Pencil, Save, Trash2, X } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { BookLoader } from "@/components/BookLoader";
import { api } from "@/lib/api";
import { formatMoney } from "@/lib/commerce";
import type { PaymentConfig, ShippingSettings, ShippingZone } from "@/types";

export default function AdminSettings() {
  const { shipping, saveShipping, notify } = useStore();
  const [baseRate, setBaseRate] = useState((shipping.baseRateMinor / 100).toString());
  const [threshold, setThreshold] = useState(shipping.freeShippingThresholdMinor === null ? "" : String(shipping.freeShippingThresholdMinor / 100));
  const [estimate, setEstimate] = useState(shipping.deliveryEstimate);
  const [pincodes, setPincodes] = useState(shipping.serviceablePincodes.join("\n"));
  const [previewPins, setPreviewPins] = useState(shipping.previewAcceptAnySixDigitPin);
  const [savingSettings, setSavingSettings] = useState(false);

  const [zones, setZones] = useState<ShippingZone[]>([]);
  const [zonesLoading, setZonesLoading] = useState(true);
  const [editingZoneId, setEditingZoneId] = useState<number>(0);
  const [zoneName, setZoneName] = useState("");
  const [zoneCountries, setZoneCountries] = useState("");
  const [zoneRateInr, setZoneRateInr] = useState("90");
  const [zoneRateUsd, setZoneRateUsd] = useState("");
  const [zoneFreeThreshold, setZoneFreeThreshold] = useState("");
  const [zoneEstimate, setZoneEstimate] = useState("");
  const [zoneServiceable, setZoneServiceable] = useState(true);
  const [zoneDefault, setZoneDefault] = useState(false);
  const [zoneBusy, setZoneBusy] = useState(false);

  const [paymentConfig, setPaymentConfig] = useState<PaymentConfig | null>(null);

  const loadSettings = useCallback(async () => {
    setZonesLoading(true);
    const [settingsRes, zonesRes, payRes] = await Promise.allSettled([
      api.get<ShippingSettings>("admin/settings/shipping"),
      api.get<ShippingZone[]>("admin/shipping-zones"),
      api.get<PaymentConfig>("payments/config"),
    ]);
    if (settingsRes.status === "fulfilled") {
      const s = settingsRes.value;
      setBaseRate((s.baseRateMinor / 100).toString());
      setThreshold(s.freeShippingThresholdMinor == null ? "" : String(s.freeShippingThresholdMinor / 100));
      setEstimate(s.deliveryEstimate || "");
      setPincodes((s.serviceablePincodes || []).join("\n"));
      setPreviewPins(Boolean(s.previewAcceptAnySixDigitPin));
    }
    if (zonesRes.status === "fulfilled") setZones(zonesRes.value);
    if (payRes.status === "fulfilled") setPaymentConfig(payRes.value);
    setZonesLoading(false);
  }, []);

  useEffect(() => { void loadSettings(); }, [loadSettings]);

  const save = async () => {
    const rate = Number(baseRate);
    const free = threshold ? Number(threshold) : null;
    if (!Number.isFinite(rate) || rate < 0 || (free !== null && (!Number.isFinite(free) || free <= 0))) {
      notify("Enter valid non-negative shipping amounts.", "error");
      return;
    }
    setSavingSettings(true);
    try {
      await saveShipping({
        baseRateMinor: Math.round(rate * 100),
        freeShippingThresholdMinor: free === null ? null : Math.round(free * 100),
        serviceablePincodes: [...new Set(pincodes.split(/\s+/).filter(pin => /^\d{6}$/.test(pin)))],
        deliveryEstimate: estimate.slice(0, 300),
        previewAcceptAnySixDigitPin: previewPins,
      });
    } catch (error) {
      notify(error instanceof Error ? error.message : "Settings save failed", "error");
    } finally {
      setSavingSettings(false);
    }
  };

  const resetZoneForm = () => {
    setEditingZoneId(0);
    setZoneName("");
    setZoneCountries("");
    setZoneRateInr("90");
    setZoneRateUsd("");
    setZoneFreeThreshold("");
    setZoneEstimate("");
    setZoneServiceable(true);
    setZoneDefault(false);
  };

  const editZone = (zone: ShippingZone) => {
    setEditingZoneId(zone.id);
    setZoneName(zone.name);
    setZoneCountries((zone.countryCodes || []).join(", "));
    setZoneRateInr(((zone.rateMinor || 0) / 100).toString());
    setZoneRateUsd(zone.rateMinorUsd != null ? (zone.rateMinorUsd / 100).toString() : "");
    setZoneFreeThreshold(zone.freeShippingThresholdMinor != null ? (zone.freeShippingThresholdMinor / 100).toString() : "");
    setZoneEstimate(zone.deliveryEstimate || "");
    setZoneServiceable(zone.isServiceable);
    setZoneDefault(zone.isDefault);
  };

  const addZone = async (event: FormEvent) => {
    event.preventDefault();
    const rateMinor = Math.round(Number(zoneRateInr) * 100);
    const rateMinorUsd = zoneRateUsd.trim() ? Math.round(Number(zoneRateUsd) * 100) : null;
    const freeMinor = zoneFreeThreshold.trim() ? Math.round(Number(zoneFreeThreshold) * 100) : null;
    if (!zoneName.trim() || !Number.isFinite(rateMinor) || rateMinor < 0) {
      notify("Enter a valid zone name and INR rate.", "error");
      return;
    }
    setZoneBusy(true);
    try {
      const saved = await api.post<ShippingZone>("admin/shipping-zones", {
        id: editingZoneId,
        name: zoneName.trim(),
        countryCodes: zoneCountries.split(",").map(c => c.trim().toUpperCase()).filter(Boolean),
        rateMinor,
        rateMinorUsd: rateMinorUsd !== null && Number.isFinite(rateMinorUsd) ? rateMinorUsd : null,
        freeShippingThresholdMinor: freeMinor !== null && Number.isFinite(freeMinor) ? freeMinor : null,
        deliveryEstimate: zoneEstimate.trim() || null,
        isServiceable: zoneServiceable,
        isDefault: zoneDefault,
      });
      setZones(current => [...current.filter(z => z.id !== saved.id), saved].sort((a, b) => a.id - b.id));
      resetZoneForm();
      notify(editingZoneId ? "Shipping zone updated" : "Shipping zone saved");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not save shipping zone", "error");
    } finally {
      setZoneBusy(false);
    }
  };

  const deleteZone = async (zone: ShippingZone) => {
    if (!window.confirm(`Delete shipping zone “${zone.name}”?`)) return;
    try {
      await api.delete(`admin/shipping-zones/${zone.id}`);
      setZones(current => current.filter(z => z.id !== zone.id));
      notify("Shipping zone deleted", "info");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not delete zone", "error");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="a-eyebrow">Store configuration</p>
        <h2 className="a-title mt-1 text-2xl">Shipping & settings</h2>
      </div>

      {/* Default Shipping Settings */}
      <div className="a-card max-w-2xl p-5 sm:p-6">
        <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">Default shipping settings</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label><span className="a-label">Base shipping rate (INR)</span><input className="a-input" type="number" min="0" step="0.01" value={baseRate} onChange={event => setBaseRate(event.target.value)} /></label>
          <label><span className="a-label">Free shipping from (optional)</span><input className="a-input" type="number" min="0" step="0.01" value={threshold} onChange={event => setThreshold(event.target.value)} placeholder="No threshold" /></label>
        </div>
        <label className="mt-4 block"><span className="a-label">Delivery estimate</span><input className="a-input" maxLength={300} value={estimate} onChange={event => setEstimate(event.target.value)} /></label>
        <label className="mt-4 block"><span className="a-label">Serviceable PIN codes (one per line; blank uses the accept-any-PIN flag)</span><textarea className="a-input min-h-32 font-mono" value={pincodes} onChange={event => setPincodes(event.target.value)} /></label>
        <label className="mt-4 flex items-center gap-2.5 text-[13px] text-slate-700 dark:text-slate-300">
          <input type="checkbox" checked={previewPins} onChange={event => setPreviewPins(event.target.checked)} />
          Accept any syntactically valid six-digit PIN (useful before go-live)
        </label>
        <div className="a-note mt-4">Checkout reads shipping settings again on the server. Client totals, free-shipping thresholds and serviceability are never authoritative.</div>
        <button className="a-btn a-btn-rose mt-5" disabled={savingSettings} onClick={() => void save()}>
          {savingSettings ? <BookLoader size="sm" label="Saving settings" /> : <Save size={15} />}
          Save shipping settings
        </button>
      </div>

      {/* Multi-Country Shipping Zones */}
      <div className="a-card p-5 sm:p-6">
        <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">Shipping zones (Domestic & International)</h3>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Configure INR / USD rates and delivery estimates per country group.</p>

        <div className="mt-4 overflow-x-auto">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Zone</th>
                <th>Countries</th>
                <th>INR rate</th>
                <th>USD rate</th>
                <th>Estimate</th>
                <th>Flags</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {zonesLoading && (
                <tr><td colSpan={7} className="py-8 text-center text-xs text-slate-500"><BookLoader size="sm" label="Loading zones" /></td></tr>
              )}
              {zones.map(zone => (
                <tr key={zone.id}>
                  <td className="font-medium text-slate-900 dark:text-slate-100">{zone.name}</td>
                  <td className="font-mono text-[11px]">{zone.countryCodes?.join(", ") || "—"}</td>
                  <td className="font-mono">{formatMoney(zone.rateMinor, "INR")}</td>
                  <td className="font-mono">{zone.rateMinorUsd != null ? formatMoney(zone.rateMinorUsd, "USD") : "—"}</td>
                  <td className="max-w-44 truncate">{zone.deliveryEstimate || "—"}</td>
                  <td className="text-[11px]">
                    {zone.isDefault && <span className="mr-1.5 font-semibold text-rose-800 dark:text-rose-400">Default</span>}
                    {zone.isServiceable ? <span className="text-emerald-700 dark:text-emerald-400">Active</span> : <span className="text-slate-400">Paused</span>}
                  </td>
                  <td className="text-right">
                    <div className="inline-flex items-center gap-1">
                      <button type="button" className="a-icon-btn" aria-label={`Edit ${zone.name}`} onClick={() => editZone(zone)}>
                        <Pencil size={14} />
                      </button>
                      <button type="button" className="a-icon-btn" aria-label={`Delete ${zone.name}`} onClick={() => void deleteZone(zone)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!zonesLoading && !zones.length && (
                <tr><td colSpan={7} className="py-8 text-center text-xs text-slate-500">No shipping zones configured yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <form onSubmit={event => void addZone(event)} className="mt-5 grid gap-3 border-t border-slate-200 pt-5 dark:border-slate-800 sm:grid-cols-3">
          <label><span className="a-label">Zone name *</span><input className="a-input" maxLength={120} value={zoneName} onChange={e => setZoneName(e.target.value)} placeholder="e.g. North America" required /></label>
          <label><span className="a-label">Country codes (comma-separated)</span><input className="a-input font-mono" value={zoneCountries} onChange={e => setZoneCountries(e.target.value)} placeholder="US, CA" /></label>
          <label><span className="a-label">Delivery estimate</span><input className="a-input" maxLength={200} value={zoneEstimate} onChange={e => setZoneEstimate(e.target.value)} placeholder="7–14 business days" /></label>
          <label><span className="a-label">Rate (INR) *</span><input className="a-input font-mono" type="number" min="0" step="0.01" value={zoneRateInr} onChange={e => setZoneRateInr(e.target.value)} required /></label>
          <label><span className="a-label">Rate (USD, optional)</span><input className="a-input font-mono" type="number" min="0" step="0.01" value={zoneRateUsd} onChange={e => setZoneRateUsd(e.target.value)} placeholder="e.g. 12.00" /></label>
          <label><span className="a-label">Free threshold (INR, optional)</span><input className="a-input font-mono" type="number" min="0" step="0.01" value={zoneFreeThreshold} onChange={e => setZoneFreeThreshold(e.target.value)} /></label>
          <div className="flex flex-wrap items-center gap-5 sm:col-span-2">
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300"><input type="checkbox" checked={zoneServiceable} onChange={e => setZoneServiceable(e.target.checked)} />Serviceable</label>
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300"><input type="checkbox" checked={zoneDefault} onChange={e => setZoneDefault(e.target.checked)} />Set as default zone</label>
          </div>
          <div className="flex items-center justify-end gap-2 sm:text-right">
            {editingZoneId > 0 && (
              <button type="button" className="a-btn a-btn-outline" onClick={resetZoneForm} disabled={zoneBusy}>
                <X size={14} />Cancel
              </button>
            )}
            <button type="submit" className="a-btn a-btn-primary" disabled={zoneBusy}>
              {editingZoneId > 0 ? <Save size={14} /> : <Plus size={14} />}
              {editingZoneId > 0 ? "Update zone" : "Add zone"}
            </button>
          </div>
        </form>
      </div>

      {/* Operational Status */}
      <div>
        <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">Operational status</h3>
        <dl className="mt-2 grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200 dark:border-slate-800 dark:bg-slate-800 sm:grid-cols-2 xl:grid-cols-4">
          <div className="bg-white p-5 dark:bg-slate-900"><dt className="text-xs text-slate-500 dark:text-slate-400">Backend</dt><dd className="mt-2 text-[13px] font-medium text-slate-900 dark:text-slate-100">MagentaPress API (.NET)</dd></div>
          <div className="bg-white p-5 dark:bg-slate-900"><dt className="text-xs text-slate-500 dark:text-slate-400">Payment provider</dt><dd className="mt-2 text-[13px] font-medium capitalize text-slate-900 dark:text-slate-100">{paymentConfig?.provider ? String(paymentConfig.provider) : "Configured server-side"}</dd></div>
          <div className="bg-white p-5 dark:bg-slate-900"><dt className="text-xs text-slate-500 dark:text-slate-400">Shipping zones</dt><dd className="mt-2 text-[13px] font-medium text-slate-900 dark:text-slate-100">{zones.length} configured</dd></div>
          <div className="bg-white p-5 dark:bg-slate-900"><dt className="text-xs text-slate-500 dark:text-slate-400">Audit history</dt><dd className="mt-2 text-[13px] font-medium text-slate-900 dark:text-slate-100">Append-only audit log on privileged mutations</dd></div>
        </dl>
      </div>
    </div>
  );
}

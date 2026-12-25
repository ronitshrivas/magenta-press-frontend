"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, CreditCard } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { formatMoney } from "@/lib/commerce";
import { BookLoader } from "@/components/BookLoader";
import type { AdjustmentDto, OutstandingPaymentDto } from "@/types";

export default function AdjustmentPaymentClient() {
  const token = useSearchParams().get("token") || "";
  const [adjustment, setAdjustment] = useState<AdjustmentDto | null>(null);
  const [loading, setLoading] = useState(Boolean(token));
  const [error, setError] = useState("");
  const [paying, setPaying] = useState(false);
  const [result, setResult] = useState<OutstandingPaymentDto | null>(null);

  useEffect(() => {
    if (!token) { setLoading(false); return; }
    let active = true;
    setLoading(true);
    setError("");
    api.get<AdjustmentDto>(`adjustment-payments?token=${encodeURIComponent(token)}`)
      .then(data => { if (active) setAdjustment(data); })
      .catch(err => { if (active) setError(err instanceof ApiError ? err.message : "This payment link is invalid or expired."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token]);

  const pay = async () => {
    if (!token) return;
    setPaying(true);
    setError("");
    try {
      const response = await api.post<OutstandingPaymentDto>("adjustment-payments", { token });
      setResult(response);
      if (response.settled && adjustment) {
        setAdjustment({ ...adjustment, status: "paid", settledAt: new Date().toISOString() });
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Payment could not be completed.");
    } finally {
      setPaying(false);
    }
  };

  return (
    <main className="narrow-shell section-space">
      <div className="border border-line bg-paper p-7 sm:p-10">
        <p className="eyebrow text-action">Order adjustment</p>
        <h1 className="type-page-title mt-3">Shipping adjustment payment</h1>

        {!token ? (
          <div className="mt-6 space-y-4">
            <p className="type-body muted">Open the full link sent to your email address to review and settle a shipping adjustment.</p>
            <Link href="/account/orders" className="button button-secondary">View my orders</Link>
          </div>
        ) : loading ? (
          <div className="flex items-center justify-center gap-3 py-12 text-sm muted">
            <BookLoader size="md" label="Loading adjustment details" />
            Loading adjustment details…
          </div>
        ) : error && !adjustment ? (
          <div className="mt-6 flex items-start gap-3 border border-[#d5a3a9] bg-[#fae9e9] p-5 text-sm text-[#9c2633]" role="alert">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <p>{error}</p>
          </div>
        ) : adjustment && (
          <div className="mt-7 space-y-6">
            <dl className="divide-y divide-line border-y border-line text-sm">
              <div className="flex justify-between gap-4 py-3.5"><dt className="muted">Order ID</dt><dd className="font-mono font-medium">{adjustment.orderId}</dd></div>
              <div className="flex justify-between gap-4 py-3.5"><dt className="muted">Reason</dt><dd className="text-right">{adjustment.reason}</dd></div>
              <div className="flex justify-between gap-4 py-3.5"><dt className="muted">Original shipping</dt><dd className="price">{formatMoney(adjustment.originalShippingMinor, adjustment.currency)}</dd></div>
              <div className="flex justify-between gap-4 py-3.5"><dt className="muted">Actual shipping</dt><dd className="price">{formatMoney(adjustment.actualShippingMinor, adjustment.currency)}</dd></div>
              <div className="flex justify-between gap-4 py-4 text-base"><dt className="font-medium">Adjustment amount</dt><dd className="price font-semibold">{formatMoney(adjustment.amountMinor, adjustment.currency)}</dd></div>
              <div className="flex justify-between gap-4 py-3.5"><dt className="muted">Status</dt><dd className="capitalize font-medium">{adjustment.status}</dd></div>
            </dl>

            {adjustment.adminRemarks && (
              <p className="border-l-2 border-action pl-4 text-sm leading-6 muted">{adjustment.adminRemarks}</p>
            )}

            {error && <p className="border border-[#d5a3a9] bg-[#fae9e9] px-4 py-3 text-sm text-[#9c2633]" role="alert">{error}</p>}

            {result && (
              <div className="flex items-start gap-3 border border-[var(--success)] bg-surface p-5 text-sm" role="status">
                <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[var(--success)]" />
                <div>
                  <p className="font-medium text-[var(--success)]">
                    {result.settled ? "Payment received. Thank you." : `Payment initiated via ${result.provider}.`}
                  </p>
                  <p className="mt-1 font-mono text-xs muted">Reference: {result.providerRef || result.paymentId}</p>
                </div>
              </div>
            )}

            {adjustment.status === "pending" && !result?.settled ? (
              <button type="button" className="button button-primary" disabled={paying} onClick={() => void pay()}>
                {paying ? <BookLoader size="sm" label="Initiating payment" /> : <CreditCard size={16} />}
                {paying ? "Processing…" : `Pay ${formatMoney(adjustment.amountMinor, adjustment.currency)}`}
              </button>
            ) : (
              <Link href="/account/orders" className="button button-secondary">Return to orders</Link>
            )}
          </div>
        )}
      </div>
    </main>
  );
}

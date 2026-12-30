"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { AlertCircle, ArrowLeft, CheckCircle2, CreditCard, LockKeyhole, PackageCheck } from "lucide-react";
import { DownloadButton } from "@/components/DownloadButton";
import { BookLoader } from "@/components/BookLoader";
import { useStore } from "@/components/StoreProvider";
import { api, ApiError } from "@/lib/api";
import { formatMoney } from "@/lib/commerce";
import { detectPaymentReturnState, isCcAvenueActive, startOrderPayment } from "@/lib/payments";
import type { OrderSummaryDto, OutstandingPaymentDto, PaymentConfig } from "@/types";

export function OrderDetailClient() {
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const created = searchParams.get("created") === "1";
  const paymentReturn = detectPaymentReturnState({
    payment: searchParams.get("payment"),
    status: searchParams.get("status"),
  });
  const { orders, requestOrderAction, refreshOrders, notify } = useStore();
  const [summary, setSummary] = useState<OrderSummaryDto | null>(null);
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfig | null>(null);
  const [paying, setPaying] = useState(false);
  const [initiatingGateway, setInitiatingGateway] = useState(false);
  const [paymentResult, setPaymentResult] = useState<OutstandingPaymentDto | null>(null);

  const loadSummary = useCallback(async () => {
    if (!id) return;
    try {
      const value = await api.get<OrderSummaryDto>(`orders/${encodeURIComponent(id)}/summary`);
      setSummary(value);
    } catch {
      // Fallback to order record if summary endpoint is unavailable.
    }
  }, [id]);

  useEffect(() => {
    void refreshOrders();
    void loadSummary();
    api.get<PaymentConfig>("payments/config").then(setPaymentConfig).catch(() => setPaymentConfig(null));
  }, [refreshOrders, loadSummary]);

  const order = orders.find(item => item.id === id);
  if (!order) {
    return (
      <div className="border-y border-line py-14">
        <h2 className="type-section">Order not found.</h2>
        <p className="mt-3 text-sm muted">It may belong to another account or is no longer available.</p>
        <Link href="/account/orders" className="button button-secondary mt-6">Back to orders</Link>
      </div>
    );
  }

  const currency = summary?.currency || order.currency || "INR";
  const canCancel = ["payment_pending", "confirmed", "processing"].includes(order.status) && !order.cancellationStatus;
  const canReturn = order.status === "delivered" && !order.returnStatus;
  const needsInitialPayment = order.status === "payment_pending" && order.paymentStatus !== "succeeded";
  const ccAvenueEnabled = isCcAvenueActive(paymentConfig);

  const payOrderNow = async () => {
    setInitiatingGateway(true);
    try {
      await startOrderPayment(order.id, paymentConfig);
    } catch (error) {
      setInitiatingGateway(false);
      notify(error instanceof Error ? error.message : "Could not connect to CCAvenue. Please try again.", "error");
    }
  };

  const payOutstanding = async () => {
    setPaying(true);
    try {
      const result = await api.post<OutstandingPaymentDto>(`orders/${encodeURIComponent(order.id)}/pay-outstanding`);
      setPaymentResult(result);
      if (result.settled) {
        notify("Outstanding balance settled.");
      } else {
        notify(`Payment initiated (${result.provider}).`, "info");
      }
      await Promise.all([refreshOrders(), loadSummary()]);
    } catch (error) {
      notify(error instanceof ApiError ? error.message : "Could not initiate outstanding payment.", "error");
    } finally {
      setPaying(false);
    }
  };

  return (
    <section>
      <Link href="/account/orders" className="mb-6 inline-flex min-h-11 items-center gap-2 text-sm muted hover:text-action">
        <ArrowLeft size={15} />All orders
      </Link>

      {paymentReturn && (
        <div
          className={`mb-7 border bg-surface p-5 ${
            paymentReturn.kind === "success"
              ? "border-[var(--success)]"
              : paymentReturn.kind === "failed"
                ? "border-[var(--error)]"
                : "border-action"
          }`}
          role={paymentReturn.kind === "failed" ? "alert" : "status"}
        >
          <p className={`font-medium ${
            paymentReturn.kind === "success"
              ? "text-[var(--success)]"
              : paymentReturn.kind === "failed"
                ? "text-[var(--error)]"
                : "text-action"
          }`}>
            {paymentReturn.kind === "success"
              ? "Payment submitted"
              : paymentReturn.kind === "aborted"
                ? "Payment cancelled"
                : paymentReturn.kind === "failed"
                  ? "Payment failed"
                  : paymentReturn.kind === "retry"
                    ? "Payment not started yet"
                    : "Payment pending confirmation"}
          </p>
          <p className="mt-1 text-sm muted">{paymentReturn.message}</p>
        </div>
      )}

      {created && !paymentReturn && (
        <div className="mb-7 border border-[var(--success)] bg-surface p-5" role="status">
          <p className="font-medium text-[var(--success)]">Order {order.id} was created.</p>
          <p className="mt-1 text-sm muted">
            {order.paymentStatus === "succeeded"
              ? "Payment is confirmed and the order is being prepared."
              : "Payment is pending; complete payment below so we can confirm and fulfil your order."}
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-start justify-between gap-5">
        <div className="min-w-0">
          <p className="eyebrow muted">Order details</p>
          <h2 className="type-section mt-3 break-all">{order.id}</h2>
          <p className="mt-2 text-sm muted">
            {new Date(order.createdAt).toLocaleString("en-IN", { dateStyle: "long", timeStyle: "short" })}
          </p>
        </div>
        <div className="text-right">
          <p className="price text-2xl">{formatMoney(summary?.revisedTotalMinor ?? order.totalMinor, currency)}</p>
          <p className="mt-1 text-xs capitalize muted">{order.paymentStatus}</p>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-y border-line py-5">
        <div className="flex items-center gap-4">
          <PackageCheck className="shrink-0 text-action" />
          <div>
            <p className="font-medium capitalize">{(summary?.fulfilmentStatus || order.status).replaceAll("_", " ")}</p>
            <p className="text-xs muted">
              {order.trackingCode ? `Tracking: ${order.trackingCode}` : "Tracking information will appear after dispatch."}
            </p>
          </div>
        </div>
        {summary && (
          <span className={`badge text-xs ${summary.canDispatch ? "border-[var(--success)] text-[var(--success)]" : "badge-accent"}`}>
            {summary.canDispatch ? "Ready to dispatch" : summary.outstandingMinor > 0 ? "Balance due" : "In review"}
          </span>
        )}
      </div>

      {/* Initial payment callout for unpaid orders */}
      {needsInitialPayment && (
        <div className="mt-6 border border-action bg-surface p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <LockKeyhole size={19} className="mt-0.5 shrink-0 text-action" />
              <div>
                <p className="font-medium text-ink">
                  Payment pending: {formatMoney(summary?.revisedTotalMinor ?? order.totalMinor, currency)}
                </p>
                <p className="mt-1 text-sm muted">
                  {ccAvenueEnabled
                    ? "Complete your payment securely on CCAvenue. Your order will be confirmed automatically once CCAvenue reports success."
                    : "Complete payment to confirm and begin fulfilment for this order."}
                </p>
              </div>
            </div>
            {ccAvenueEnabled && (
              <button
                type="button"
                className="button button-primary shrink-0"
                disabled={initiatingGateway}
                onClick={() => void payOrderNow()}
              >
                {initiatingGateway ? <BookLoader size="sm" label="Redirecting to CCAvenue" /> : <CreditCard size={16} />}
                {initiatingGateway ? "Redirecting…" : "Pay now with CCAvenue"}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Outstanding payment callout */}
      {summary && summary.outstandingMinor > 0 && (
        <div className="mt-6 border border-action bg-surface p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertCircle size={19} className="mt-0.5 shrink-0 text-action" />
              <div>
                <p className="font-medium text-ink">Outstanding balance: {formatMoney(summary.outstandingMinor, currency)}</p>
                <p className="mt-1 text-sm muted">
                  Please settle the remaining amount to continue order dispatch.
                </p>
                {paymentResult && (
                  <p className="mt-2 text-xs muted">
                    Payment ref: <span className="font-mono">{paymentResult.providerRef || paymentResult.paymentId}</span> · {paymentResult.settled ? "Settled" : `Pending via ${paymentResult.provider}`}
                  </p>
                )}
              </div>
            </div>
            <button type="button" className="button button-primary shrink-0" disabled={paying} onClick={() => void payOutstanding()}>
              {paying ? <BookLoader size="sm" label="Initiating payment" /> : <CreditCard size={16} />}
              {paying ? "Processing…" : "Pay outstanding"}
            </button>
          </div>
        </div>
      )}

      {/* Items */}
      <div className="mt-8 border-t border-line">
        {order.items.map(item => (
          <div key={item.bookId} className="flex flex-wrap items-center justify-between gap-4 border-b border-line py-5">
            <div className="min-w-0">
              <Link href={`/${item.slug}`} className="font-medium hover:text-action">{item.title}</Link>
              <p className="mt-1 text-xs muted">{item.language} · Quantity {item.quantity}</p>
            </div>
            <div className="flex items-center gap-4">
              <span className="price">{formatMoney(item.priceMinor * item.quantity, currency)}</span>
              {item.type !== "physical_book" && order.paymentStatus === "succeeded" && (
                <DownloadButton orderId={order.id} productId={item.bookId} />
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Server Financial Ledger */}
      <dl className="ml-auto mt-6 max-w-sm space-y-3 text-sm">
        <div className="flex justify-between"><dt className="muted">Subtotal</dt><dd className="price">{formatMoney(order.subtotalMinor, currency)}</dd></div>
        <div className="flex justify-between"><dt className="muted">Shipping</dt><dd className="price">{formatMoney(order.shippingMinor, currency)}</dd></div>
        {summary && summary.totalAdjustmentsMinor !== 0 && (
          <div className="flex justify-between">
            <dt className="muted">Shipping adjustments</dt>
            <dd className="price">{formatMoney(summary.totalAdjustmentsMinor, currency)}</dd>
          </div>
        )}
        <div className="flex justify-between border-t border-line pt-4 text-base">
          <dt className="font-medium">Total</dt>
          <dd className="price">{formatMoney(summary?.revisedTotalMinor ?? order.totalMinor, currency)}</dd>
        </div>
        {summary && (
          <>
            <div className="flex justify-between text-xs"><dt className="muted">Payments received</dt><dd className="price">{formatMoney(summary.totalPaymentsReceivedMinor, currency)}</dd></div>
            {summary.totalRefundsMinor > 0 && (
              <div className="flex justify-between text-xs"><dt className="muted">Refunds issued</dt><dd className="price">-{formatMoney(summary.totalRefundsMinor, currency)}</dd></div>
            )}
            <div className="flex justify-between text-xs"><dt className="muted">Outstanding</dt><dd className="price">{formatMoney(summary.outstandingMinor, currency)}</dd></div>
          </>
        )}
      </dl>

      {/* Adjustments, Payments & Refunds */}
      {summary && (summary.adjustments.length > 0 || summary.payments.length > 0 || summary.refunds.length > 0) && (
        <div className="mt-8 space-y-6 border-t border-line pt-7">
          {summary.adjustments.length > 0 && (
            <div>
              <h3 className="font-medium">Shipping adjustments</h3>
              <ul className="mt-3 divide-y divide-line border-y border-line text-sm">
                {summary.adjustments.map(adj => (
                  <li key={adj.id} className="flex flex-wrap items-start justify-between gap-3 py-3.5">
                    <div className="min-w-0">
                      <p className="font-medium">{adj.reason}</p>
                      <p className="mt-0.5 text-xs muted">
                        Original {formatMoney(adj.originalShippingMinor, adj.currency)} → Actual {formatMoney(adj.actualShippingMinor, adj.currency)}
                        {adj.adminRemarks ? ` · ${adj.adminRemarks}` : ""}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="price">{formatMoney(adj.amountMinor, adj.currency)}</p>
                      <p className="text-xs capitalize muted">{adj.status}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {summary.payments.length > 0 && (
            <div>
              <h3 className="font-medium">Payment records</h3>
              <ul className="mt-3 divide-y divide-line border-y border-line text-sm">
                {summary.payments.map(payment => (
                  <li key={payment.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <p className="capitalize">{payment.kind} payment · {payment.provider}</p>
                      <p className="text-xs muted">{new Date(payment.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</p>
                    </div>
                    <div className="text-right">
                      <p className="price">{formatMoney(payment.amountMinor, payment.currency)}</p>
                      <p className="inline-flex items-center gap-1 text-xs capitalize muted">
                        {payment.status === "succeeded" && <CheckCircle2 size={12} className="text-[var(--success)]" />}
                        {payment.status}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {summary.refunds.length > 0 && (
            <div>
              <h3 className="font-medium">Refunds</h3>
              <ul className="mt-3 divide-y divide-line border-y border-line text-sm">
                {summary.refunds.map(refund => (
                  <li key={refund.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <p>{refund.reason || "Order refund"}</p>
                      <p className="text-xs muted">{new Date(refund.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}</p>
                    </div>
                    <p className="price">{formatMoney(refund.amountMinor, refund.currency)}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Address & provider summary */}
      <div className="mt-8 grid gap-6 border-t border-line pt-7 sm:grid-cols-2">
        <div>
          <h3 className="font-medium">Delivery address</h3>
          <address className="mt-3 text-sm not-italic leading-6 muted">
            {order.address.fullName}<br />
            {order.address.line1}{order.address.line2 && <><br />{order.address.line2}</>}<br />
            {order.address.city}, {order.address.state} {order.address.pincode}<br />
            {order.address.country}<br />
            {order.address.phone}
          </address>
        </div>
        <div>
          <h3 className="font-medium">Payment status</h3>
          <div className="mt-3 border border-line p-4 text-sm">
            <p className="capitalize">{order.paymentProvider} · {order.paymentStatus}</p>
            {order.paymentReference && <p className="mt-1 font-mono text-xs muted">Ref: {order.paymentReference}</p>}
            <p className="mt-2 text-xs muted">Payment status is always decided by the server.</p>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="mt-8 flex flex-wrap gap-3 border-t border-line pt-7">
        {canCancel && (
          <button className="button button-secondary" onClick={() => void requestOrderAction(order.id, "cancellation")}>
            {order.status === "payment_pending" ? "Cancel unpaid order" : "Request cancellation"}
          </button>
        )}
        {canReturn && (
          <button className="button button-secondary" onClick={() => void requestOrderAction(order.id, "return")}>
            Request return
          </button>
        )}
        {order.cancellationStatus === "requested" && <p className="text-sm muted">Cancellation requested. An administrator will review the order.</p>}
        {order.returnStatus === "requested" && <p className="text-sm muted">Return requested. An administrator will review the order.</p>}
      </div>
    </section>
  );
}

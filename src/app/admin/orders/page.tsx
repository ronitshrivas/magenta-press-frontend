"use client";

import { useCallback, useState, type FormEvent } from "react";
import { AdminEditor } from "@/components/AdminEditor";
import { FileSpreadsheet, RefreshCw, Send, Trash2, X, XCircle } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { useAdminOrders } from "@/hooks/useAdminOrders";
import { BookLoader } from "@/components/BookLoader";
import { api } from "@/lib/api";
import { canTransitionOrder, formatMoney } from "@/lib/commerce";
import type { Order, OrderStatus, OrderSummaryDto } from "@/types";

const statuses: OrderStatus[] = [
  "payment_pending",
  "confirmed",
  "processing",
  "awaiting_adjustment_payment",
  "ready_for_dispatch",
  "shipped",
  "delivered",
  "cancelled",
];

function CustomerDetails({ order }: { order: Order }) {
  const { address, email } = order;
  const lines = [
    address?.line1,
    address?.line2,
    [address?.city, address?.state].filter(Boolean).join(", "),
    [address?.pincode, address?.country].filter(Boolean).join(" · "),
  ].filter(line => line?.trim());

  return (
    <section className="grid gap-4 rounded-lg border border-slate-200 p-4 text-sm wrap-anywhere sm:grid-cols-2 dark:border-slate-700">
      <div className="space-y-1">
        <h4 className="a-label">Customer</h4>
        <p className="font-semibold">{address?.fullName || "Name unavailable"}</p>
        {email && <a className="block hover:underline" href={`mailto:${email}`}>{email}</a>}
        {address?.phone && <a className="block hover:underline" href={`tel:${address.phone}`}>{address.phone}</a>}
      </div>
      <div className="space-y-1">
        <h4 className="a-label">Shipping address</h4>
        <address className="whitespace-pre-line not-italic">{lines.join("\n") || "Address unavailable"}</address>
      </div>
    </section>
  );
}

export default function AdminOrders() {
  const { updateOrder, notify } = useStore();
  const { orders, setRemote, loading, reload } = useAdminOrders();
  const [editing,setEditing] = useState<Order>();
  const [status,setStatus] = useState<OrderStatus>("payment_pending");
  const [tracking,setTracking] = useState("");
  const [filter, setFilter] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [summary, setSummary] = useState<OrderSummaryDto | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);

  // Adjustment creation form state
  const [origShip, setOrigShip] = useState("0");
  const [actualShip, setActualShip] = useState("0");
  const [reason, setReason] = useState("");
  const [remarks, setRemarks] = useState("");
  const [sendRequest, setSendRequest] = useState(true);
  const [adjBusy, setAdjBusy] = useState(false);

  const visible = orders.filter(order => !filter || order.status === filter);

  const deleteOrder = async (order: Order) => {
    if (loading || deletingId !== null) return;
    if (!window.confirm(`Delete order ${order.id} for ${order.email}?\nTotal: ${formatMoney(order.totalMinor, order.currency)}\n\nThis action cannot be undone from the admin panel.`)) return;
    setDeletingId(order.id);
    try {
      await api.delete(`admin/orders/${encodeURIComponent(order.id)}`);
      setRemote(current => current.filter(item => item.id !== order.id));
      notify(`Order ${order.id} deleted`, "info");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not delete order", "error");
    } finally {
      setDeletingId(null);
    }
  };

  const update = async (order: Order, patch: Partial<Order>) => {
    try {
      const updated = await updateOrder(order.id, patch);
      setRemote(current => current.map(item => item.id === order.id ? updated : item));
      if (selectedOrder?.id === order.id) setSelectedOrder(updated);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Order update failed", "error");
    }
  };

  const openSummary = useCallback(async (order: Order) => {
    setSelectedOrder(order);
    setSummary(null);
    setSummaryLoading(true);
    setOrigShip(((order.shippingMinor || 0) / 100).toString());
    setActualShip(((order.shippingMinor || 0) / 100).toString());
    setReason("");
    setRemarks("");
    setSendRequest(true);
    try {
      const data = await api.get<OrderSummaryDto>(`admin/orders/${encodeURIComponent(order.id)}/summary`);
      setSummary(data);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not load order summary", "error");
    } finally {
      setSummaryLoading(false);
    }
  }, [notify]);

  const refreshSummary = async (orderId: string) => {
    try {
      const data = await api.get<OrderSummaryDto>(`admin/orders/${encodeURIComponent(orderId)}/summary`);
      setSummary(data);
      await reload();
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not refresh summary", "error");
    }
  };

  const createAdjustment = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedOrder) return;
    const origMinor = Math.round(Number(origShip) * 100);
    const actualMinor = Math.round(Number(actualShip) * 100);
    if (!Number.isFinite(origMinor) || origMinor < 0 || !Number.isFinite(actualMinor) || actualMinor < 0 || !reason.trim()) {
      notify("Enter valid non-negative shipping amounts and a reason.", "error");
      return;
    }
    setAdjBusy(true);
    try {
      await api.post(`admin/orders/${encodeURIComponent(selectedOrder.id)}/adjustments`, {
        originalShippingMinor: origMinor,
        actualShippingMinor: actualMinor,
        reason: reason.trim(),
        adminRemarks: remarks.trim() || null,
        sendPaymentRequest: sendRequest,
      });
      notify("Shipping adjustment created");
      setReason("");
      setRemarks("");
      await refreshSummary(selectedOrder.id);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not create adjustment", "error");
    } finally {
      setAdjBusy(false);
    }
  };

  const adjustmentAction = async (adjustmentId: string, action: "cancel" | "resend") => {
    if (!selectedOrder) return;
    setAdjBusy(true);
    try {
      await api.post(`admin/orders/${encodeURIComponent(selectedOrder.id)}/adjustments/${encodeURIComponent(adjustmentId)}/${action}`);
      notify(action === "cancel" ? "Adjustment cancelled" : "Payment request resent");
      await refreshSummary(selectedOrder.id);
    } catch (error) {
      notify(error instanceof Error ? error.message : `Could not ${action} adjustment`, "error");
    } finally {
      setAdjBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="a-eyebrow">Fulfilment & payments</p>
          <h2 className="a-title mt-1 text-2xl">Orders</h2>
        </div>
        <div className="flex items-center gap-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">{visible.length} orders in view</p>
          <button type="button" className="a-btn a-btn-outline" onClick={() => void reload()} disabled={loading || deletingId !== null}>
            <RefreshCw size={13} />Refresh
          </button>
        </div>
      </div>

      {/* Filter bar */}
      <div className="a-card flex items-center gap-1 overflow-x-auto p-2">
        <button
          onClick={() => setFilter("")}
          className={`shrink-0 whitespace-nowrap rounded px-3 py-1.5 text-xs font-medium transition-colors ${!filter ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900" : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"}`}
        >
          All statuses <span className="ml-1 font-mono opacity-75">{orders.length}</span>
        </button>
        {statuses.map(status => {
          const count = orders.filter(order => order.status === status).length;
          const active = filter === status;
          return (
            <button
              key={status}
              onClick={() => setFilter(active ? "" : status)}
              className={`shrink-0 whitespace-nowrap rounded px-3 py-1.5 text-xs font-medium capitalize transition-colors ${active ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900" : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"}`}
            >
              {status.replaceAll("_", " ")} <span className="ml-1 font-mono opacity-75">{count}</span>
            </button>
          );
        })}
      </div>

      <div className="a-card overflow-x-auto">
        <table className="admin-table">
          <thead>
            <tr>
              <th className="px-4">Order</th>
              <th>Customer</th>
              <th>Total</th>
              <th>Payment</th>
              <th>Status</th>
              <th>Tracking</th>
              <th>Requests</th>
              <th className="px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={8} className="py-10">
                  <div className="flex items-center justify-center gap-3 text-xs text-slate-500">
                    <BookLoader size="sm" label="Loading orders" />Loading orders…
                  </div>
                </td>
              </tr>
            )}
            {visible.map(order => (
              <tr key={order.id} inert={deletingId === order.id} aria-busy={deletingId === order.id}>
                <td className="px-4">
                  <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">{order.id}</span>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400">{new Date(order.createdAt).toLocaleDateString("en-IN")}</span>
                </td>
                <td>
                  <span className="block max-w-48 truncate font-medium text-slate-900 dark:text-slate-100">{order.email}</span>
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">{[order.address?.pincode, order.address?.country].filter(Boolean).join(" · ")}</span>
                </td>
                <td className="whitespace-nowrap font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {formatMoney(order.totalMinor, order.currency)}
                </td>
                <td className="capitalize">
                  {order.paymentStatus}
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400">{order.paymentProvider}</span>
                </td>
                <td className="capitalize">{order.status.replaceAll("_"," ")}</td>
                <td>
                  <button className="a-btn a-btn-outline" aria-label={"Edit order " + order.id} onClick={() => {
                    setEditing(order);
                    setStatus(order.status);
                    setTracking(order.trackingCode || "");
                  }}>{order.trackingCode || "Edit order"}</button>
                </td>
                <td>
                  <div className="space-y-1.5">
                    {order.cancellationStatus === "requested" && (
                      <button className="a-text-action block" onClick={() => void update(order, { cancellationStatus: "approved", status: "cancelled" })}>
                        Approve cancellation
                      </button>
                    )}
                    {order.returnStatus === "requested" && (
                      <button className="a-text-action block" onClick={() => void update(order, { returnStatus: "approved" })}>
                        Approve return
                      </button>
                    )}
                    {!order.cancellationStatus && !order.returnStatus && <span className="text-slate-400 dark:text-slate-500">None</span>}
                  </div>
                </td>
                <td className="px-4 text-right">
                  <div className="flex items-center justify-end gap-3">
                    <button type="button" className="a-btn a-btn-outline" onClick={() => void openSummary(order)}>
                      <FileSpreadsheet size={13} />Summary
                    </button>
                    <button type="button" aria-label={`Delete order ${order.id}`}
                      className="inline-flex min-h-9 items-center gap-1 text-xs font-medium text-rose-700 hover:underline disabled:opacity-50 dark:text-rose-400"
                      disabled={loading || deletingId !== null} onClick={() => void deleteOrder(order)}>
                      <Trash2 size={13} />{deletingId === order.id ? "Deleting…" : "Delete"}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!visible.length && !loading && (
          <p className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">No orders match this view.</p>
        )}
      </div>

      {/* Order Summary & Adjustments Modal */}
      {editing && <AdminEditor title="Edit order" submit="Save order" onClose={() => setEditing(undefined)}
        onSave={async () => {
          const changes: Partial<Order> = {};
          if (status !== editing.status) changes.status = status;
          if (tracking.trim() !== (editing.trackingCode || "")) changes.trackingCode = tracking.trim();
          if (Object.keys(changes).length) {
            const updated = await updateOrder(editing.id,changes);
            setRemote(current => current.map(item => item.id === editing.id ? updated : item));
          }
          setEditing(undefined);
        }}>
        <div className="editor-stack">
          <div className="editor-panel">
            <strong>#{editing.id}</strong><small>{editing.email}</small>
            <div className="mt-4 flex justify-between gap-3"><span>Total</span><strong>{formatMoney(editing.totalMinor, editing.currency)}</strong></div>
          </div>
          <label><span className="a-label">Order status</span>
            <select className="a-input capitalize" value={status} onChange={event => setStatus(event.target.value as OrderStatus)}>
              {statuses.map(value => <option key={value} value={value} disabled={value !== editing.status && !canTransitionOrder(editing.status,value)}>{value.replaceAll("_"," ")}</option>)}
            </select>
          </label>
          <label><span className="a-label">Tracking code</span><input className="a-input" value={tracking} onChange={event => setTracking(event.target.value)} /></label>
        </div>
      </AdminEditor>}
      {selectedOrder && (
        <div
          className="order-editor fixed inset-0 z-[90] grid place-items-center bg-slate-950/55 p-3 sm:p-6"
          role="presentation"
          onClick={event => { if (event.target === event.currentTarget && !adjBusy) setSelectedOrder(null); }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-summary-title"
            className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900"
          >
            <header className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <div>
                <h3 id="order-summary-title" className="font-display text-base font-semibold">
                  Order ledger · <span className="font-mono">{selectedOrder.id}</span>
                </h3>
              </div>
              <button type="button" className="a-icon-btn" aria-label="Close" onClick={() => setSelectedOrder(null)}>
                <X size={18} />
              </button>
            </header>

            <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-5">
              <CustomerDetails order={selectedOrder} />
              {summaryLoading ? (
                <div className="flex items-center justify-center gap-3 py-10 text-xs text-slate-500">
                  <BookLoader size="sm" label="Loading order ledger" />Loading ledger…
                </div>
              ) : summary ? (
                <>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <div className="rounded border border-slate-200 p-3 dark:border-slate-700">
                      <span className="text-[11px] text-slate-500">Original total</span>
                      <p className="mt-1 font-mono text-sm font-semibold">{formatMoney(summary.originalTotalMinor, summary.currency)}</p>
                    </div>
                    <div className="rounded border border-slate-200 p-3 dark:border-slate-700">
                      <span className="text-[11px] text-slate-500">Adjustments</span>
                      <p className="mt-1 font-mono text-sm font-semibold">{formatMoney(summary.totalAdjustmentsMinor, summary.currency)}</p>
                    </div>
                    <div className="rounded border border-slate-200 p-3 dark:border-slate-700">
                      <span className="text-[11px] text-slate-500">Revised total</span>
                      <p className="mt-1 font-mono text-sm font-semibold">{formatMoney(summary.revisedTotalMinor, summary.currency)}</p>
                    </div>
                    <div className="rounded border border-slate-200 p-3 dark:border-slate-700">
                      <span className="text-[11px] text-slate-500">Received</span>
                      <p className="mt-1 font-mono text-sm font-semibold text-emerald-700 dark:text-emerald-400">{formatMoney(summary.totalPaymentsReceivedMinor, summary.currency)}</p>
                    </div>
                    <div className="rounded border border-slate-200 p-3 dark:border-slate-700">
                      <span className="text-[11px] text-slate-500">Refunds</span>
                      <p className="mt-1 font-mono text-sm font-semibold">{formatMoney(summary.totalRefundsMinor, summary.currency)}</p>
                    </div>
                    <div className="rounded border border-slate-200 p-3 dark:border-slate-700">
                      <span className="text-[11px] text-slate-500">Outstanding</span>
                      <p className={`mt-1 font-mono text-sm font-semibold ${summary.outstandingMinor > 0 ? "text-rose-700 dark:text-rose-400" : ""}`}>
                        {formatMoney(summary.outstandingMinor, summary.currency)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs dark:border-slate-700 dark:bg-slate-800/60">
                    <span>Fulfilment: <strong className="capitalize">{summary.fulfilmentStatus.replaceAll("_", " ")}</strong></span>
                    <span className={summary.canDispatch ? "font-semibold text-emerald-700 dark:text-emerald-400" : "font-semibold text-amber-700 dark:text-amber-400"}>
                      {summary.canDispatch ? "Can dispatch" : "Blocked from dispatch"}
                    </span>
                  </div>

                  {/* Existing Adjustments */}
                  <div>
                    <h4 className="font-display text-sm font-semibold">Shipping adjustments ({summary.adjustments.length})</h4>
                    {summary.adjustments.length ? (
                      <div className="mt-2 divide-y divide-slate-100 rounded border border-slate-200 dark:divide-slate-800 dark:border-slate-700">
                        {summary.adjustments.map(adj => (
                          <div key={adj.id} className="flex flex-wrap items-center justify-between gap-3 p-3 text-xs">
                            <div className="min-w-0">
                              <p className="font-medium text-slate-900 dark:text-slate-100">{adj.reason}</p>
                              <p className="mt-0.5 text-slate-500">
                                {formatMoney(adj.originalShippingMinor, adj.currency)} → {formatMoney(adj.actualShippingMinor, adj.currency)}
                                {" · "}Δ {formatMoney(adj.amountMinor, adj.currency)}
                                {" · "}<span className="capitalize">{adj.status}</span>
                              </p>
                              {adj.adminRemarks && <p className="mt-0.5 text-slate-400">{adj.adminRemarks}</p>}
                            </div>
                            {adj.status === "pending" && (
                              <div className="flex items-center gap-2">
                                <button type="button" className="a-btn a-btn-outline" disabled={adjBusy} onClick={() => void adjustmentAction(adj.id, "resend")}>
                                  <Send size={12} />Resend
                                </button>
                                <button type="button" className="a-btn a-btn-outline" disabled={adjBusy} onClick={() => void adjustmentAction(adj.id, "cancel")}>
                                  <XCircle size={12} />Cancel
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-2 text-xs text-slate-500">No shipping adjustments yet.</p>
                    )}
                  </div>

                  {/* Create Adjustment Form */}
                  <form onSubmit={event => void createAdjustment(event)} className="space-y-3 rounded border border-slate-200 p-4 dark:border-slate-700">
                    <h4 className="font-display text-sm font-semibold">Create shipping adjustment</h4>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label>
                        <span className="a-label">Original shipping ({summary.currency})</span>
                        <input className="a-input font-mono" type="number" min="0" step="0.01" value={origShip} onChange={e => setOrigShip(e.target.value)} required />
                      </label>
                      <label>
                        <span className="a-label">Actual shipping ({summary.currency})</span>
                        <input className="a-input font-mono" type="number" min="0" step="0.01" value={actualShip} onChange={e => setActualShip(e.target.value)} required />
                      </label>
                    </div>
                    <label className="block">
                      <span className="a-label">Reason *</span>
                      <input className="a-input" maxLength={500} value={reason} onChange={e => setReason(e.target.value)} placeholder="e.g. International courier rate difference" required />
                    </label>
                    <label className="block">
                      <span className="a-label">Admin remarks (optional)</span>
                      <textarea className="a-input min-h-16" maxLength={2000} value={remarks} onChange={e => setRemarks(e.target.value)} />
                    </label>
                    <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                      <input type="checkbox" checked={sendRequest} onChange={e => setSendRequest(e.target.checked)} />
                      Send payment request email to customer
                    </label>
                    <button type="submit" className="a-btn a-btn-rose" disabled={adjBusy}>
                      {adjBusy && <BookLoader size="sm" label="Creating adjustment" />}
                      Create adjustment
                    </button>
                  </form>

                  {/* Payments & Refunds */}
                  {summary.payments.length > 0 && (
                    <div>
                      <h4 className="font-display text-sm font-semibold">Payments ({summary.payments.length})</h4>
                      <div className="mt-2 divide-y divide-slate-100 rounded border border-slate-200 dark:divide-slate-800 dark:border-slate-700">
                        {summary.payments.map(payment => (
                          <div key={payment.id} className="flex items-center justify-between p-3 text-xs">
                            <span className="capitalize">{payment.kind} · {payment.provider} · {payment.status}</span>
                            <span className="font-mono font-semibold">{formatMoney(payment.amountMinor, payment.currency)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <p className="py-8 text-center text-xs text-slate-500">Order summary unavailable.</p>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

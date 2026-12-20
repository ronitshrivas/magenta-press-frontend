"use client";

import { useState } from "react";
import { useStore } from "@/components/StoreProvider";
import { useAdminOrders } from "@/hooks/useAdminOrders";
import { BookLoader } from "@/components/BookLoader";
import { canTransitionOrder, formatMoney } from "@/lib/commerce";
import type { Order, OrderStatus } from "@/types";

const statuses: OrderStatus[] = ["payment_pending", "confirmed", "processing", "shipped", "delivered", "cancelled"];
export default function AdminOrders() {
  const { updateOrder, notify } = useStore();
  const { orders, setRemote, loading } = useAdminOrders();
  const [filter, setFilter] = useState("");
  const visible = orders.filter(order => !filter || order.status === filter);
  const update = async (order: Order, patch: Partial<Order>) => { try { const updated = await updateOrder(order.id, patch); setRemote(current => current.map(item => item.id === order.id ? updated : item)); } catch (error) { notify(error instanceof Error ? error.message : "Order update failed", "error"); } };
  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="a-eyebrow">Fulfilment & payments</p>
          <h2 className="a-title mt-1 text-2xl">Orders</h2>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">{visible.length} orders in the current authorized view</p>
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
            <tr><th className="px-4">Order</th><th>Customer</th><th>Total</th><th>Payment</th><th>Status</th><th>Tracking</th><th className="px-4">Requests</th></tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={7} className="py-10"><div className="flex items-center justify-center gap-3 text-xs text-slate-500"><BookLoader size="sm" label="Loading orders" />Loading orders…</div></td></tr>}
            {visible.map(order => (
              <tr key={order.id}>
                <td className="px-4">
                  <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">{order.id}</span>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400">{new Date(order.createdAt).toLocaleDateString("en-IN")}</span>
                </td>
                <td>
                  <span className="block max-w-48 truncate font-medium text-slate-900 dark:text-slate-100">{order.email}</span>
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">{order.address.pincode}</span>
                </td>
                <td className="whitespace-nowrap font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">{formatMoney(order.totalMinor)}</td>
                <td className="capitalize">
                  {order.paymentStatus}
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400">{order.paymentProvider}</span>
                </td>
                <td>
                  <select
                    className="a-input w-36 capitalize"
                    value={order.status}
                    onChange={event => void update(order, { status: event.target.value as OrderStatus })}
                  >
                    {statuses.map(status => <option key={status} value={status} disabled={!canTransitionOrder(order.status, status)}>{status.replaceAll("_", " ")}</option>)}
                  </select>
                </td>
                <td>
                  <input
                    className="a-input w-36 font-mono"
                    defaultValue={order.trackingCode || ""}
                    placeholder="Tracking code"
                    onBlur={event => { if (event.target.value !== (order.trackingCode || "")) void update(order, { trackingCode: event.target.value }); }}
                  />
                </td>
                <td className="px-4">
                  <div className="space-y-1.5">
                    {order.cancellationStatus === "requested" && <button className="a-text-action block" onClick={() => void update(order, { cancellationStatus: "approved", status: "cancelled" })}>Approve cancellation</button>}
                    {order.returnStatus === "requested" && <button className="a-text-action block" onClick={() => void update(order, { returnStatus: "approved" })}>Approve return</button>}
                    {!order.cancellationStatus && !order.returnStatus && <span className="text-slate-400 dark:text-slate-500">None</span>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!visible.length && !loading && <p className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">No orders match this view.</p>}
      </div>
    </div>
  );
}

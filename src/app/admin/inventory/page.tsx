"use client";

import { useState } from "react";
import { AdminEditor } from "@/components/AdminEditor";
import Image from "next/image";
import { coverUrl } from "@/lib/image-url";
import type { ProductSummary } from "@/types";
import { useStore } from "@/components/StoreProvider";

export default function InventoryAdmin() {
  const { products, adjustInventory } = useStore();
  const [item,setItem] = useState<ProductSummary>();
  const [mode,setMode] = useState("set");
  const [quantity,setQuantity] = useState("");
  const [reason,setReason] = useState("");
  const current = item?.stock ?? 0;
  const next = mode === "set" ? Number(quantity) : current + Number(quantity) * (mode === "remove" ? -1 : 1);
  const save = async () => {
    if (!item || !quantity || !Number.isSafeInteger(next) || next < 0) throw new Error("Enter a quantity that leaves at least zero copies.");
    if (!reason.trim()) throw new Error("Enter a reason for the adjustment.");
    await adjustInventory(item.id,next,reason.trim());
    setItem(undefined);
  };
  return (
    <div className="space-y-5">
      <div>
        <p className="a-eyebrow">Stock control</p>
        <h2 className="a-title mt-1 text-2xl">Inventory</h2>
        <p className="mt-2 max-w-2xl text-[13px] text-slate-500 dark:text-slate-400">Migrated source records did not expose stock counts. Enabling tracked inventory starts from an explicit administrator-entered quantity; it never assumes a value from availability.</p>
      </div>

      <div className="a-card overflow-x-auto">
        <table className="admin-table">
          <thead>
            <tr><th className="px-4">Product</th><th>Availability</th><th>Tracking</th><th className="text-right">Current stock</th><th className="text-right">Action</th></tr>
          </thead>
          <tbody>
            {products.map(product => (
              <tr key={product.id}>
                <td className="px-4">
                  <span className="block max-w-xs font-medium text-slate-900 dark:text-slate-100">{product.title}</span>
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">{product.id} · {product.language}</span>
                </td>
                <td className="capitalize">{product.availability}</td>
                <td>{product.trackInventory
                  ? <span className="font-medium text-emerald-700 dark:text-emerald-400">Tracked</span>
                  : <span className="text-slate-400 dark:text-slate-500">Not tracked</span>}</td>
                <td className="text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">{product.trackInventory ? product.stock ?? 0 : "—"}</td>
                <td className="text-right">
                  <button className="a-btn a-btn-outline" onClick={() => {
                    setItem(product); setMode("set"); setQuantity(""); setReason("");
                  }}>Adjust stock</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {item && <AdminEditor title="Adjust stock" submit="Update stock" onSave={save} onClose={() => setItem(undefined)}>
        <div className="editor-stack">
          <div className="editor-panel flex items-center gap-4">
            <Image width={42} height={63} alt="" src={coverUrl(item)} />
            <div><strong>{item.title}</strong><small>{item.language}</small></div>
          </div>
          <div className="flex justify-between">Current stock <strong>{item.trackInventory ? current + " copies" : "Not tracked"}</strong></div>
          <label><span className="a-label">Adjustment</span>
            <select className="a-input" value={mode} onChange={event => setMode(event.target.value)}>
              <option value="set">Set quantity</option>
              {item.trackInventory && <><option value="add">Add copies</option><option value="remove">Remove copies</option></>}
            </select>
          </label>
          <label><span className="a-label">Quantity</span><input className="a-input" required type="number" min="0" step="1" value={quantity} onChange={event => setQuantity(event.target.value)} /></label>
          <label><span className="a-label">Reason</span><input className="a-input" required maxLength={180} placeholder="e.g. Warehouse recount" value={reason} onChange={event => setReason(event.target.value)} /></label>
          <div className="flex justify-between">New stock <strong>{quantity ? next : "Pending"}</strong></div>
        </div>
      </AdminEditor>}
    </div>
  );
}

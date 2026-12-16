"use client";

import { useState } from "react";
import { Save } from "lucide-react";
import { useStore } from "@/components/StoreProvider";

export default function InventoryAdmin() {
  const { products, adjustInventory, notify } = useStore();
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const update = async (id: string) => { const quantity = Number(quantities[id]); try { await adjustInventory(id, quantity); } catch (error) { notify(error instanceof Error ? error.message : "Inventory update failed", "error"); } };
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
            <tr><th className="px-4">Product</th><th>Availability</th><th>Tracking</th><th className="text-right">Current stock</th><th>New quantity</th><th className="px-4 text-right"><span className="sr-only">Save</span></th></tr>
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
                <td>
                  <input
                    className="a-input w-28"
                    type="number"
                    min="0"
                    step="1"
                    value={quantities[product.id] ?? ""}
                    onChange={event => setQuantities(current => ({ ...current, [product.id]: event.target.value }))}
                    placeholder="Quantity"
                    aria-label={`Stock for ${product.title}`}
                  />
                </td>
                <td className="px-4 text-right">
                  <button className="a-icon-btn" disabled={quantities[product.id] === undefined} onClick={() => void update(product.id)} aria-label={`Save stock for ${product.title}`}><Save size={15} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import { Save } from "lucide-react";
import { useStore } from "@/components/StoreProvider";

export default function InventoryAdmin() {
  const { products, adjustInventory, notify } = useStore();
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const update = async (id: string) => { const quantity = Number(quantities[id]); try { await adjustInventory(id, quantity); } catch (error) { notify(error instanceof Error ? error.message : "Inventory update failed", "error"); } };
  return <section><p className="eyebrow muted">Stock control</p><h2 className="editorial-title mt-3 text-4xl">Inventory</h2><p className="mt-4 max-w-2xl text-sm muted">Migrated source records did not expose stock counts. Enabling tracked inventory starts from an explicit administrator-entered quantity; it never assumes a value from availability.</p><div className="mt-7 overflow-x-auto border-t border-line"><table className="admin-table"><thead><tr><th>Product</th><th>Availability</th><th>Tracking</th><th>Current stock</th><th>New quantity</th><th></th></tr></thead><tbody>{products.map(product => <tr key={product.id}><td><span className="block max-w-xs font-medium">{product.title}</span><span className="text-xs muted">{product.id} · {product.language}</span></td><td className="capitalize">{product.availability}</td><td>{product.trackInventory ? "Tracked" : "Not tracked"}</td><td>{product.trackInventory ? product.stock ?? 0 : "—"}</td><td><input className="input w-28" type="number" min="0" step="1" value={quantities[product.id] ?? ""} onChange={event => setQuantities(current => ({ ...current, [product.id]: event.target.value }))} placeholder="Quantity" aria-label={`Stock for ${product.title}`} /></td><td><button className="icon-button" disabled={quantities[product.id] === undefined} onClick={() => void update(product.id)} aria-label={`Save stock for ${product.title}`}><Save size={15} /></button></td></tr>)}</tbody></table></div></section>;
}

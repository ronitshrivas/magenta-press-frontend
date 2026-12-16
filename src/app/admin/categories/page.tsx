"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Trash2 } from "lucide-react";
import { useStore } from "@/components/StoreProvider";

export default function CategoriesAdmin() {
  const { categories, saveCategory, deleteCategory, moveCategory, products, notify } = useStore();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const run = (operation: () => Promise<void>) => { void operation().catch(error => notify(error instanceof Error ? error.message : "Category update failed", "error")); };
  const add = () => { const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); if (!slug) return; run(() => saveCategory({ id: slug, name: name.trim(), slug, description: description.trim(), productCount: 0, status: "published", order: categories.length + 1 })); setName(""); setDescription(""); };
  return (
    <div className="space-y-5">
      <div>
        <p className="a-eyebrow">Catalogue structure</p>
        <h2 className="a-title mt-1 text-2xl">Categories</h2>
      </div>

      <div className="a-card p-5">
        <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">Add category</h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <input className="a-input" value={name} onChange={event => setName(event.target.value)} placeholder="Category name" />
          <input className="a-input" value={description} onChange={event => setDescription(event.target.value)} placeholder="Short description" />
          <button className="a-btn a-btn-primary" onClick={add} disabled={!name.trim()}><Plus size={15} />Add</button>
        </div>
      </div>

      <div className="a-card divide-y divide-slate-100 dark:divide-slate-800">
        {categories.map((category, index) => (
          <article key={category.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5">
            <div className="flex">
              <button className="a-icon-btn" disabled={index === 0} onClick={() => moveCategory(category.id, -1)} aria-label="Move category up"><ArrowUp size={15} /></button>
              <button className="a-icon-btn" disabled={index === categories.length - 1} onClick={() => moveCategory(category.id, 1)} aria-label="Move category down"><ArrowDown size={15} /></button>
            </div>
            <div className="min-w-48 flex-1">
              <h3 className="text-[13px] font-medium text-slate-900 dark:text-slate-100">{category.name}</h3>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                <span className="font-mono">/{category.slug}</span> · <span className="font-mono tabular-nums">{products.filter(product => product.category === category.slug).length}</span> assigned products
              </p>
            </div>
            {category.status !== "published" && <span className="rounded border border-slate-200 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-500 dark:border-slate-700 dark:text-slate-400">Hidden</span>}
            <button
              className="a-icon-btn"
              onClick={() => run(() => saveCategory({ ...category, status: category.status === "published" ? "deleted" : "published" }))}
              aria-label="Toggle category publication"
              title={category.status === "published" ? "Hide category" : "Publish category"}
            >
              {category.status === "published" ? <Eye size={15} /> : <EyeOff size={15} />}
            </button>
            <button className="a-icon-btn" onClick={() => run(() => deleteCategory(category))} aria-label={`Delete ${category.name}`}><Trash2 size={15} /></button>
          </article>
        ))}
      </div>
    </div>
  );
}

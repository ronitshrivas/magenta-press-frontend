"use client";

import { useState } from "react";
import { AdminEditor } from "@/components/AdminEditor";
import type { Category } from "@/types";
import { Pencil, ArrowDown, ArrowUp, Eye, EyeOff, Plus, Trash2 } from "lucide-react";
import { useStore } from "@/components/StoreProvider";

export default function CategoriesAdmin() {
  const { categories, saveCategory, deleteCategory, moveCategory, products, notify } = useStore();
  const [editing,setEditing] = useState<Category | null>();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const run = (operation: () => Promise<void>) => { void operation().catch(error => notify(error instanceof Error ? error.message : "Category update failed", "error")); };
  const open = (category: Category | null) => {
    setName(category?.name ?? "");
    setDescription(category?.description ?? "");
    setEditing(category);
  };
  const save = async () => {
    const slug = editing?.slug ?? name.trim().toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
    if (!slug || !name.trim()) throw new Error("Enter a category name.");
    if (categories.some(c => c.id !== editing?.id && (c.slug === slug || c.name.toLowerCase() === name.trim().toLowerCase()))) throw new Error("This category already exists.");
    await saveCategory({
      ...(editing ?? {id:slug, slug, productCount:0, status:"published", order:categories.length+1}),
      name:name.trim(), description:description.trim()
    });
    setEditing(undefined);
  };
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="a-title text-2xl">Categories</h2>
        <button className="a-btn a-btn-rose" onClick={() => open(null)}><Plus size={16} />Add category</button>
      </div>
      {editing !== undefined && <AdminEditor title={editing ? "Edit category" : "Add category"} submit="Save category" onClose={() => setEditing(undefined)} onSave={save}>
        <div className="editor-stack">
          <label><span className="a-label">Category name</span><input className="a-input" required value={name} onChange={event => setName(event.target.value)} /></label>
          <label><span className="a-label">Short description</span><textarea rows={3} className="a-input" value={description} onChange={event => setDescription(event.target.value)} /></label>
        </div>
      </AdminEditor>}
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
            <button className="a-icon-btn" aria-label={"Edit " + category.name} onClick={() => open(category)}><Pencil size={16} /></button>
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

"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from "lucide-react";
import { useStore } from "@/components/StoreProvider";

export default function CategoriesAdmin() {
  const { categories, saveCategory, deleteCategory, moveCategory, products } = useStore();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const add = () => { const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); if (!slug) return; saveCategory({ id: slug, name: name.trim(), slug, description: description.trim(), productCount: 0, status: "published" }); setName(""); setDescription(""); };
  return <section><p className="eyebrow muted">Catalogue structure</p><h2 className="editorial-title mt-3 text-4xl">Categories</h2><div className="mt-7 border-y border-line py-6"><h3 className="font-medium">Add category</h3><div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]"><input className="input" value={name} onChange={event => setName(event.target.value)} placeholder="Category name" /><input className="input" value={description} onChange={event => setDescription(event.target.value)} placeholder="Short description" /><button className="button button-primary" onClick={add} disabled={!name.trim()}><Plus size={15} />Add</button></div></div><div className="mt-6 divide-y divide-line border-y border-line">{categories.map((category, index) => <article key={category.id} className="flex flex-wrap items-center gap-4 py-5"><div className="flex"><button className="icon-button" disabled={index === 0} onClick={() => moveCategory(category.id, -1)} aria-label="Move category up"><ArrowUp size={15} /></button><button className="icon-button" disabled={index === categories.length - 1} onClick={() => moveCategory(category.id, 1)} aria-label="Move category down"><ArrowDown size={15} /></button></div><div className="min-w-48 flex-1"><h3 className="font-medium">{category.name}</h3><p className="mt-1 text-xs muted">/{category.slug} · {products.filter(product => product.category === category.slug).length} assigned products</p></div><button className="icon-button" onClick={() => saveCategory({ ...category, status: category.status === "published" ? "deleted" : "published" })} aria-label="Toggle category publication"><Save size={15} /></button><button className="icon-button" onClick={() => deleteCategory(category)} aria-label={`Delete ${category.name}`}><Trash2 size={15} /></button></article>)}</div></section>;
}

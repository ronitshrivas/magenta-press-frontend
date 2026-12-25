"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AnimatePresence, motion } from "framer-motion";
import { MapPin, Pencil, Plus, Trash2, X } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { getCountryOptions, toCountryCode, toCountryName } from "@/lib/countries";
import type { Address } from "@/types";

const schema = z.object({
  fullName: z.string().trim().min(2),
  phone: z.string().regex(/^[+]?[0-9\s-]{10,15}$/),
  line1: z.string().trim().min(5),
  line2: z.string().optional(),
  city: z.string().trim().min(2),
  state: z.string().trim().min(2),
  pincode: z.string().trim().min(1).max(20),
  country: z.string().trim().min(2).max(80),
  isDefault: z.boolean()
}).superRefine((data, ctx) => {
  if (data.country === "India") {
    if (!/^\d{6}$/.test(data.pincode)) {
      ctx.addIssue({ code: "custom", path: ["pincode"], message: "Enter a 6-digit PIN code." });
    }
  } else if (!/^[A-Za-z0-9\s-]{3,20}$/.test(data.pincode)) {
    ctx.addIssue({ code: "custom", path: ["pincode"], message: "Enter a valid postal / ZIP code." });
  }
});
type Values = z.infer<typeof schema>;
const blank: Values = { fullName: "", phone: "", line1: "", line2: "", city: "", state: "", pincode: "", country: "India", isDefault: false };

export default function AddressesPage() {
  const { addresses, saveAddress, removeAddress } = useStore();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<string>();
  const { register, handleSubmit, reset, watch, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: blank });
  const selectedCountry = watch("country");
  const isIndia = (selectedCountry || "India") === "India";
  const countryOptions = getCountryOptions(selectedCountry);
  const edit = (address?: Address) => { setEditing(address?.id); reset(address ? { fullName: address.fullName, phone: address.phone, line1: address.line1, line2: address.line2 || "", city: address.city, state: address.state, pincode: address.pincode, country: toCountryName(address.country), isDefault: Boolean(address.isDefault) } : { ...blank, isDefault: !addresses.length }); setOpen(true); };
  const submit = async (values: Values) => { await saveAddress({ ...values, country: toCountryCode(values.country), id: editing }); setOpen(false); };
  return <section><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow muted">Delivery details</p><h2 className="editorial-title mt-3 text-4xl">Address book</h2></div><button className="button button-primary" onClick={() => edit()}><Plus size={16} />Add address</button></div>
    {addresses.length ? <div className="mt-8 grid gap-px border border-line bg-line sm:grid-cols-2">{addresses.map(address => <article key={address.id} className="bg-paper p-6"><div className="flex items-start justify-between gap-4"><MapPin size={19} className="text-action" />{address.isDefault && <span className="badge">Default</span>}</div><h3 className="mt-5 font-medium">{address.fullName}</h3><address className="mt-3 text-sm not-italic leading-6 muted">{address.line1}{address.line2 && <>, {address.line2}</>}<br />{address.city}, {address.state} {address.pincode}<br />{toCountryName(address.country)}<br />{address.phone}</address><div className="mt-5 flex gap-2"><button className="button button-secondary px-3 py-2 text-xs" onClick={() => edit(address)}><Pencil size={14} />Edit</button><button className="button button-secondary px-3 py-2 text-xs" onClick={() => removeAddress(address.id)}><Trash2 size={14} />Remove</button></div></article>)}</div> : <div className="mt-8 border-y border-line py-14 text-center"><MapPin className="mx-auto muted" /><h3 className="editorial-title mt-4 text-3xl">No saved addresses.</h3><p className="mt-3 text-sm muted">Add a delivery address to make future checkouts faster.</p></div>}
    <AnimatePresence>{open && <><motion.button className="drawer-backdrop" aria-label="Close address form" onClick={() => setOpen(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} /><motion.div role="dialog" aria-modal="true" aria-labelledby="address-title" className="modal-panel max-h-[92dvh] overflow-auto p-6 sm:p-8" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 15 }}><div className="flex items-center justify-between"><h3 id="address-title" className="editorial-title text-3xl">{editing ? "Edit address" : "New address"}</h3><button className="icon-button" onClick={() => setOpen(false)} aria-label="Close"><X size={18} /></button></div><form onSubmit={handleSubmit(submit)} className="mt-6 grid gap-4 sm:grid-cols-2"><AddressField label="Full name" error={errors.fullName?.message}><input className="input" {...register("fullName")} autoComplete="name" /></AddressField><AddressField label="Phone" error={errors.phone?.message}><input className="input" {...register("phone")} autoComplete="tel" /></AddressField><div className="sm:col-span-2"><AddressField label="Address line 1" error={errors.line1?.message}><input className="input" {...register("line1")} /></AddressField></div><div className="sm:col-span-2"><AddressField label="Address line 2"><input className="input" {...register("line2")} /></AddressField></div><AddressField label="City" error={errors.city?.message}><input className="input" {...register("city")} /></AddressField><AddressField label="State" error={errors.state?.message}><input className="input" {...register("state")} /></AddressField><AddressField label={isIndia ? "PIN code" : "Postal / ZIP code"} error={errors.pincode?.message}><input className="input" {...register("pincode")} inputMode={isIndia ? "numeric" : "text"} maxLength={isIndia ? 6 : 20} /></AddressField><AddressField label="Country" error={errors.country?.message}><select className="input" {...register("country")} autoComplete="country-name">{countryOptions.map(name => <option key={name} value={name}>{name}</option>)}</select></AddressField><label className="flex min-h-11 items-center gap-3 text-sm sm:col-span-2"><input type="checkbox" {...register("isDefault")} className="h-4 w-4 accent-[var(--action)]" />Use as my default address</label><button className="button button-primary sm:col-span-2">Save address</button></form></motion.div></>}</AnimatePresence>
  </section>;
}
function AddressField({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) { return <label className="block"><span className="label">{label}</span>{children}{error && <span className="field-error">{error}</span>}</label>; }

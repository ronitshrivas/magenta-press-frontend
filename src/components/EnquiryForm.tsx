"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Send } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { BookLoader } from "@/components/BookLoader";

const schema = z.object({ name: z.string().trim().min(2, "Enter your name."), email: z.string().email("Enter a valid email."), phone: z.string().trim().max(20).optional(), topic: z.string().min(1), message: z.string().trim().min(10, "Tell us a little more so we can help.") });
type Values = z.infer<typeof schema>;
export function EnquiryForm({ initialTopic = "General enquiry" }: { initialTopic?: string }) {
  const { addEnquiry, user, notify } = useStore();
  const [sent, setSent] = useState(false);
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { name: user?.displayName || "", email: user?.email || "", phone: "", topic: initialTopic, message: "" } });
  const submit = async (values: Values) => { try { await addEnquiry(values); setSent(true); reset({ ...values, message: "" }); } catch (error) { notify(error instanceof Error ? error.message : "The enquiry could not be recorded.", "error"); } };
  return <div className="shell section-space"><div className="grid gap-12 md:grid-cols-12"><header className="md:col-span-5"><p className="eyebrow text-action">Contact MagentaPress</p><h1 className="editorial-title mt-4 text-5xl md:text-6xl">How can we help?</h1><p className="mt-5 max-w-md muted">Ask about a title, language edition, order, wholesale purchase or distribution. Required fields are validated before the enquiry is recorded.</p><div className="mt-8 border-t border-line pt-5 text-sm"><a href="mailto:info@magentapress.in" className="text-action">info@magentapress.in</a><p className="mt-2 muted">+91 63630 83590 · +91 93430 71537</p></div></header><div className="md:col-span-7">{sent && <div className="mb-6 border border-[var(--success)] p-5" role="status"><p className="font-medium text-[var(--success)]">Enquiry recorded.</p><p className="mt-1 text-sm muted">The press can now review your message.</p></div>}<form onSubmit={handleSubmit(submit)} className="grid gap-5 sm:grid-cols-2" noValidate><EnquiryField label="Name *" error={errors.name?.message}><input className="input" {...register("name")} autoComplete="name" /></EnquiryField><EnquiryField label="Email *" error={errors.email?.message}><input className="input" type="email" {...register("email")} autoComplete="email" /></EnquiryField><EnquiryField label="Phone (optional)" error={errors.phone?.message}><input className="input" {...register("phone")} autoComplete="tel" /></EnquiryField><EnquiryField label="Topic"><select className="input" {...register("topic")}>{["General enquiry", "Order support", "Wholesale and bulk orders", "Distribution and bookstores", "Editorial", "Digital editions"].map(topic => <option key={topic}>{topic}</option>)}</select></EnquiryField><div className="sm:col-span-2"><EnquiryField label="Message *" error={errors.message?.message}><textarea className="input min-h-40 resize-y py-3" {...register("message")} /></EnquiryField></div><button className="button button-primary sm:col-span-2 sm:w-fit" disabled={isSubmitting}>{isSubmitting ? <BookLoader size="sm" label="Sending enquiry" /> : <Send size={15} />}{isSubmitting ? "Recording…" : "Send enquiry"}</button></form></div></div></div>;
}
function EnquiryField({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) { return <label className="block"><span className="label">{label}</span>{children}<span className="field-error">{error}</span></label>; }

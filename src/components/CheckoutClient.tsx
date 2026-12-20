"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, LockKeyhole, ShoppingBag } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { BookLoader } from "@/components/BookLoader";
import { api } from "@/lib/api";
import { calculateShipping, cartSubtotal, formatMoney } from "@/lib/commerce";
import type { Address, Quote } from "@/types";
import type { ReactElement } from "react";

const schema = z.object({
  fullName: z.string().trim().min(2, "Enter the recipient’s full name."),
  phone: z.string().trim().regex(/^[+]?[0-9\s-]{10,15}$/, "Enter a valid phone number."),
  line1: z.string().trim().min(5, "Enter a street address."),
  line2: z.string().trim().optional(),
  city: z.string().trim().min(2, "Enter a city."),
  state: z.string().trim().min(2, "Enter a state."),
  pincode: z.string().regex(/^\d{6}$/, "Enter a 6-digit PIN code."),
  country: z.literal("India")
});
type FormValues = z.infer<typeof schema>;

export function CheckoutClient() {
  const { user, hydrated, cart, addresses, checkout, shipping, notify } = useStore();
  const router = useRouter();
  const [quote, setQuote] = useState<Quote | null>(null);
  const { register, handleSubmit, reset, watch, formState: { errors, isSubmitting } } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { fullName: "", phone: "", line1: "", line2: "", city: "", state: "", pincode: "", country: "India" as const } });
  const pincode = watch("pincode");
  useEffect(() => {
    const saved = addresses.find(address => address.isDefault) || addresses[0];
    reset(saved ? { fullName: saved.fullName, phone: saved.phone, line1: saved.line1, line2: saved.line2 || "", city: saved.city, state: saved.state, pincode: saved.pincode, country: saved.country } : { fullName: user?.displayName || "", phone: "", line1: "", line2: "", city: "", state: "", pincode: "", country: "India" as const });
  }, [addresses, reset, user?.displayName]);
  // Server-authoritative totals once the PIN code is known; local estimate otherwise.
  useEffect(() => {
    let active = true;
    if (!user || !cart.length) { setQuote(null); return; }
    const suffix = /^\d{6}$/.test(pincode || "") ? `?pincode=${pincode}` : "";
    api.get<Quote>(`checkout/quote${suffix}`).then(value => { if (active) setQuote(value); }).catch(() => { if (active) setQuote(null); });
    return () => { active = false; };
  }, [user, cart, pincode]);
  if (!hydrated) return <div className="book-loader-pageview" aria-busy="true"><BookLoader size="lg" label="Loading checkout" /></div>;
  if (!user) return <div className="narrow-shell section-space text-center"><LockKeyhole className="mx-auto muted" /><h1 className="editorial-title mt-6 text-5xl">Sign in to check out.</h1><p className="mt-4 muted">Your cart will remain here while you sign in or create an account.</p><Link href="/login?next=/checkout" className="button button-primary mt-7">Sign in or register</Link></div>;
  if (!cart.length) return <div className="narrow-shell section-space text-center"><ShoppingBag className="mx-auto muted" /><h1 className="editorial-title mt-6 text-5xl">Your cart is empty.</h1><Link href="/shop/books" className="button button-primary mt-7">Browse books</Link></div>;
  const subtotal = quote?.subtotalMinor ?? cartSubtotal(cart);
  const shippingCost = quote?.shippingMinor ?? calculateShipping(subtotal, shipping);
  const submit = async (values: FormValues) => {
    const saved = addresses.find(address =>
      address.line1 === values.line1 && address.pincode === values.pincode && address.phone === values.phone);
    try {
      const order = await checkout(saved
        ? { addressId: saved.id }
        : { address: { ...values, isDefault: !addresses.length } as Omit<Address, "id"> });
      router.push(`/account/orders/${order.id}?created=1`);
      router.refresh();
    } catch (error) { notify(error instanceof Error ? error.message : "Checkout could not be completed. Review the pending order before retrying.", "error"); }
  };
  return <div className="shell section-space pt-10">
    <Link href="/cart" className="mb-7 inline-flex min-h-11 items-center gap-2 text-sm muted"><ArrowLeft size={15} />Back to cart</Link>
    <div className="grid gap-12 lg:grid-cols-[1fr_360px]">
      <div><p className="eyebrow muted">Secure checkout</p><h1 className="editorial-title mt-4 text-5xl">Delivery details</h1><p className="mt-4 text-sm muted">Ordering as <span className="text-ink">{user.email}</span></p>
        <form onSubmit={handleSubmit(submit)} className="mt-9" noValidate>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Full name" error={errors.fullName?.message}><input {...register("fullName")} className="input" autoComplete="name" /></Field>
            <Field label="Phone" error={errors.phone?.message}><input {...register("phone")} className="input" autoComplete="tel" inputMode="tel" /></Field>
            <div className="sm:col-span-2"><Field label="Address line 1" error={errors.line1?.message}><input {...register("line1")} className="input" autoComplete="address-line1" /></Field></div>
            <div className="sm:col-span-2"><Field label="Address line 2 (optional)" error={errors.line2?.message}><input {...register("line2")} className="input" autoComplete="address-line2" /></Field></div>
            <Field label="City" error={errors.city?.message}><input {...register("city")} className="input" autoComplete="address-level2" /></Field>
            <Field label="State" error={errors.state?.message}><input {...register("state")} className="input" autoComplete="address-level1" /></Field>
            <Field label="PIN code" error={errors.pincode?.message}><input {...register("pincode")} className="input" inputMode="numeric" maxLength={6} autoComplete="postal-code" /></Field>
            <Field label="Country" error={errors.country?.message}><input {...register("country")} className="input" autoComplete="country-name" /></Field>
          </div>
          <div className="mt-8 border border-line bg-surface p-5"><h2 className="font-medium">Payment</h2><p className="mt-2 text-sm muted">The server prices the order from the verified catalogue and confirms payment status in the order record. Totals shown here come from the server quote.</p></div>
          <button className="button button-primary mt-7 w-full sm:w-auto" disabled={isSubmitting}>{isSubmitting ? <BookLoader size="sm" label="Placing order" /> : <LockKeyhole size={16} />}{isSubmitting ? "Placing order…" : "Place order"}</button>
        </form>
      </div>
      <aside className="h-fit border border-line bg-surface p-6 lg:sticky lg:top-32"><h2 className="editorial-title text-3xl">Your order</h2><div className="mt-5 max-h-72 space-y-4 overflow-auto border-b border-line pb-5">{cart.map(line => <div key={line.bookId} className="flex justify-between gap-4 text-sm"><span><span className="block">{line.title}</span><span className="text-xs muted">Qty {line.quantity} · {line.language}</span></span><span className="shrink-0">{formatMoney(line.priceMinor * line.quantity)}</span></div>)}</div><dl className="mt-5 space-y-3 text-sm"><div className="flex justify-between"><dt className="muted">Subtotal</dt><dd>{formatMoney(subtotal)}</dd></div><div className="flex justify-between"><dt className="muted">Shipping</dt><dd>{formatMoney(shippingCost)}</dd></div></dl><div className="mt-5 flex items-end justify-between border-t border-line pt-5"><span>Total</span><strong className="editorial-title text-3xl font-medium">{formatMoney(subtotal + shippingCost)}</strong></div></aside>
    </div>
  </div>;
}

function Field({ label, error, children }: { label: string; error?: string; children: ReactElement<{ className?: string; "aria-invalid"?: boolean }> }) {
  return <label className="block"><span className="label">{label}</span>{children}<span className="field-error">{error}</span></label>;
}

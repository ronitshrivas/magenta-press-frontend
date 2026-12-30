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
import { calculateShipping, formatMoney } from "@/lib/commerce";
import { getCountryOptions, toCountryCode, toCountryName } from "@/lib/countries";
import { isCcAvenueActive, startOrderPayment } from "@/lib/payments";
import type { Address, PaymentConfig, Quote } from "@/types";
import type { ReactElement } from "react";

const schema = z.object({
  fullName: z.string().trim().min(2, "Enter the recipient’s full name."),
  phone: z.string().trim().regex(/^[+]?[0-9\s-]{10,15}$/, "Enter a valid phone number."),
  line1: z.string().trim().min(5, "Enter a street address."),
  line2: z.string().trim().optional(),
  city: z.string().trim().min(2, "Enter a city."),
  state: z.string().trim().min(2, "Enter a state or province."),
  pincode: z.string().trim().min(1, "Enter a postal code.").max(20),
  country: z.string().trim().min(2, "Select a country.").max(80)
}).superRefine((data, ctx) => {
  if (data.country === "India") {
    if (!/^\d{6}$/.test(data.pincode)) {
      ctx.addIssue({ code: "custom", path: ["pincode"], message: "Enter a 6-digit PIN code." });
    }
  } else if (!/^[A-Za-z0-9\s-]{3,20}$/.test(data.pincode)) {
    ctx.addIssue({ code: "custom", path: ["pincode"], message: "Enter a valid postal / ZIP code." });
  }
});
type FormValues = z.infer<typeof schema>;

export function CheckoutClient() {
  const { user, hydrated, cart, subtotalMinor, addresses, checkout, shipping, notify, currency: storeCurrency } = useStore();
  const router = useRouter();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfig | null>(null);
  const [redirectingPayment, setRedirectingPayment] = useState(false);
  const { register, handleSubmit, reset, watch, formState: { errors, isSubmitting } } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { fullName: "", phone: "", line1: "", line2: "", city: "", state: "", pincode: "", country: "India" } });
  const pincode = watch("pincode");
  const country = watch("country");
  useEffect(() => {
    const saved = addresses.find(address => address.isDefault) || addresses[0];
    reset(saved ? { fullName: saved.fullName, phone: saved.phone, line1: saved.line1, line2: saved.line2 || "", city: saved.city, state: saved.state, pincode: saved.pincode, country: toCountryName(saved.country) } : { fullName: user?.displayName || "", phone: "", line1: "", line2: "", city: "", state: "", pincode: "", country: "India" });
  }, [addresses, reset, user?.displayName]);
  useEffect(() => {
    api.get<PaymentConfig>("payments/config").then(setPaymentConfig).catch(() => setPaymentConfig(null));
  }, []);
  const countryCode = toCountryCode(country);
  const isIndia = countryCode === "IN";
  const countryOptions = getCountryOptions(country);
  // Server-authoritative totals keyed by ISO-2 country code (matches admin ShippingZone.countryCodes).
  useEffect(() => {
    let active = true;
    if (!user || !cart.length) { setQuote(null); setQuoteLoading(false); return; }
    const params = new URLSearchParams();
    const cleanPin = (pincode || "").trim();
    if (isIndia ? /^\d{6}$/.test(cleanPin) : cleanPin.length >= 3) params.set("pincode", cleanPin);
    if (countryCode) params.set("country", countryCode);
    params.set("currency", storeCurrency);
    setQuote(null);
    setQuoteLoading(true);
    api.get<Quote>(`checkout/quote?${params.toString()}`)
      .then(value => { if (active) setQuote(value); })
      .catch(() => { if (active) setQuote(null); })
      .finally(() => { if (active) setQuoteLoading(false); });
    return () => { active = false; };
  }, [user, cart, pincode, countryCode, isIndia, storeCurrency]);
  if (!hydrated) return <div className="book-loader-pageview" aria-busy="true"><BookLoader size="lg" label="Loading checkout" /></div>;
  if (!user) return <div className="narrow-shell section-space text-center"><LockKeyhole className="mx-auto muted" /><h1 className="type-page-title mt-6">Sign in to check out.</h1><p className="type-body mt-4 muted">Your cart will remain here while you sign in or create an account.</p><Link href="/login?next=/checkout" className="button button-primary mt-7">Sign in or register</Link></div>;
  if (!cart.length) return <div className="narrow-shell section-space text-center"><ShoppingBag className="mx-auto muted" /><h1 className="type-page-title mt-6">Your cart is empty.</h1><Link href="/shop/books" className="button button-primary mt-7">Browse books</Link></div>;
  if (cart.some(line => !line.currency) || (quote && (quote.currency !== storeCurrency || quote.subtotalMinor !== subtotalMinor))) {
    return <div className="narrow-shell section-space text-center" role="status">Prices could not be confirmed in {storeCurrency}. <Link href="/cart" className="underline">Review your bag</Link></div>;
  }
  const currency = storeCurrency;
  const subtotal = subtotalMinor;
  const shippingCost = quote?.shippingMinor ?? (currency === "INR" ? calculateShipping(subtotal, shipping) : 0);
  const total = quote?.totalMinor ?? (subtotal + shippingCost);
  const ccAvenueEnabled = isCcAvenueActive(paymentConfig);
  const submit = async (values: FormValues) => {
    const saved = addresses.find(address =>
      address.line1 === values.line1 && address.pincode === values.pincode && address.phone === values.phone);
    let order: Awaited<ReturnType<typeof checkout>>;
    try {
      order = await checkout(saved && toCountryCode(saved.country) === countryCode
        ? { addressId: saved.id }
        : { address: { ...values, country: countryCode, isDefault: !addresses.length } as Omit<Address, "id"> });
    } catch (error) {
      notify(error instanceof Error ? error.message : "Checkout could not be completed. Review the pending order before retrying.", "error");
      return;
    }

    if (ccAvenueEnabled && order.paymentStatus !== "succeeded" && order.status === "payment_pending") {
      setRedirectingPayment(true);
      try {
        await startOrderPayment(order.id, paymentConfig);
        return;
      } catch (error) {
        setRedirectingPayment(false);
        notify(
          error instanceof Error ? error.message : "Could not start CCAvenue payment. Retry from your order page.",
          "error"
        );
        router.push(`/account/orders/${order.id}?created=1&payment=retry`);
        router.refresh();
        return;
      }
    }

    router.push(`/account/orders/${order.id}?created=1`);
    router.refresh();
  };
  return <div className="shell section-space pt-10">
    <Link href="/cart" className="mb-7 inline-flex min-h-11 items-center gap-2 text-sm muted"><ArrowLeft size={15} />Back to cart</Link>
    <div className="grid gap-12 lg:grid-cols-[1fr_360px]">
      <div><p className="eyebrow muted">Secure checkout</p><h1 className="type-page-title mt-4">Delivery details</h1><p className="mt-4 text-sm muted">Ordering as <span className="text-ink">{user.email}</span></p>
        <form onSubmit={handleSubmit(submit)} className="mt-9" noValidate>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Full name" error={errors.fullName?.message}><input {...register("fullName")} className="input" autoComplete="name" /></Field>
            <Field label="Phone" error={errors.phone?.message}><input {...register("phone")} className="input" autoComplete="tel" inputMode="tel" /></Field>
            <div className="sm:col-span-2"><Field label="Address line 1" error={errors.line1?.message}><input {...register("line1")} className="input" autoComplete="address-line1" /></Field></div>
            <div className="sm:col-span-2"><Field label="Address line 2 (optional)" error={errors.line2?.message}><input {...register("line2")} className="input" autoComplete="address-line2" /></Field></div>
            <Field label="City" error={errors.city?.message}><input {...register("city")} className="input" autoComplete="address-level2" /></Field>
            <Field label={isIndia ? "State" : "State / Province"} error={errors.state?.message}><input {...register("state")} className="input" autoComplete="address-level1" /></Field>
            <Field label={isIndia ? "PIN code" : "Postal / ZIP code"} error={errors.pincode?.message}>
              <input
                {...register("pincode")}
                className="input"
                inputMode={isIndia ? "numeric" : "text"}
                maxLength={isIndia ? 6 : 20}
                autoComplete="postal-code"
              />
            </Field>
            <Field label="Country" error={errors.country?.message}>
              <select {...register("country")} className="input" autoComplete="country-name">
                {countryOptions.map(name => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            </Field>
          </div>
          <div className="mt-8 border border-line bg-surface p-5">
            <h2 className="font-medium">Payment</h2>
            <p className="mt-2 text-sm muted">
              {ccAvenueEnabled
                ? "After creating your order, you will be securely redirected to CCAvenue to pay using card, UPI, net banking, or wallet. Your order is confirmed only after CCAvenue verifies the payment with our server."
                : "The server prices the order from the verified catalogue and confirms payment status in the order record."}
              {quote?.deliveryEstimate ? ` ${quote.deliveryEstimate}` : ""}
            </p>
            {quote && !quote.pincodeServiceable && (
              <p className="mt-2 text-xs font-medium text-[var(--error)]">
                This PIN code / country may require a shipping quote confirmation before dispatch.
              </p>
            )}
          </div>
          {currency === "USD" && !quote && !quoteLoading && <p role="status">Waiting for a confirmed USD total. Check your delivery address or try again.</p>}
          <button
            className="button button-primary mt-7 w-full sm:w-auto"
            disabled={isSubmitting || redirectingPayment || quoteLoading || (currency === "USD" && !quote)}
          >
            {isSubmitting || redirectingPayment ? <BookLoader size="sm" label={redirectingPayment ? "Redirecting to CCAvenue" : "Placing order"} /> : <LockKeyhole size={16} />}
            {redirectingPayment
              ? "Redirecting to CCAvenue…"
              : isSubmitting
                ? "Creating order…"
                : ccAvenueEnabled
                  ? "Pay securely with CCAvenue"
                  : "Place order"}
          </button>
        </form>
      </div>
      <aside className="h-fit border border-line bg-surface p-6 lg:sticky lg:top-32"><h2 className="editorial-title text-3xl">Your order</h2><div className="mt-5 max-h-72 space-y-4 overflow-auto border-b border-line pb-5">{cart.map(line => <div key={line.bookId} className="flex justify-between gap-4 text-sm"><span><span className="block">{line.title}</span><span className="text-xs muted">Qty {line.quantity} · {line.language}</span></span><span className="shrink-0 price">{formatMoney(line.lineTotalMinor, currency)}</span></div>)}</div><dl className="mt-5 space-y-3 text-sm"><div className="flex justify-between"><dt className="muted">Subtotal</dt><dd className="price">{formatMoney(subtotal, currency)}</dd></div><div className="flex justify-between"><dt className="muted">Shipping</dt><dd className="price">{quoteLoading ? "Calculating…" : formatMoney(shippingCost, currency)}</dd></div></dl><div className="mt-5 flex items-end justify-between border-t border-line pt-5"><span>Total</span><strong className="editorial-title text-3xl font-medium">{formatMoney(total, currency)}</strong></div></aside>
    </div>
  </div>;
}

function Field({ label, error, children }: { label: string; error?: string; children: ReactElement<{ className?: string; "aria-invalid"?: boolean }> }) {
  return <label className="block"><span className="label">{label}</span>{children}<span className="field-error">{error}</span></label>;
}

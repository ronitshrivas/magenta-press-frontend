"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { BookLoader } from "@/components/BookLoader";

const loginSchema = z.object({ email: z.string().email("Enter a valid email address."), password: z.string().min(8, "Password must contain at least 8 characters.") });
const registerSchema = loginSchema.extend({ name: z.string().trim().min(2, "Enter your name."), confirm: z.string() }).refine(data => data.password === data.confirm, { message: "Passwords do not match.", path: ["confirm"] });
type Values = { email: string; password: string; name?: string; confirm?: string };

export function AuthForm({ mode, next = "/account" }: { mode: "login" | "register"; next?: string }) {
  const { signIn, register: createAccount, user } = useStore();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const isRegister = mode === "register";
  const { register, handleSubmit, formState: { errors } } = useForm<Values>({ resolver: zodResolver(isRegister ? registerSchema : loginSchema), defaultValues: { email: "", password: "", name: "", confirm: "" } });
  const destination = next.startsWith("/") && !next.startsWith("//") ? next : "/account";
  const run = async (values: Values) => {
    setBusy(true); setFormError("");
    try {
      if (isRegister) await createAccount(values.name || "Reader", values.email, values.password);
      else await signIn(values.email, values.password);
      router.push(destination);
      router.refresh();
    } catch (error) { setFormError(error instanceof Error ? error.message : "Authentication could not be completed."); }
    finally { setBusy(false); }
  };
  if (user) return <div className="narrow-shell section-space text-center"><p className="eyebrow muted">Already signed in</p><h1 className="editorial-title mt-4 text-5xl">Welcome back.</h1><p className="mt-4 muted">{user.email}</p><Link href={destination} className="button button-primary mt-7">Continue<ArrowRight size={16} /></Link></div>;
  return <div className="shell section-space">
    <div className="mx-auto max-w-md">
      <p className="eyebrow text-action">MagentaPress account</p>
      <h1 className="editorial-title mt-4 text-5xl">{mode === "login" ? "Welcome back." : "Create your account."}</h1>
      <p className="mt-4 text-sm muted">{mode === "login" ? "Access your orders, addresses, wishlist and digital library." : "One account for every order and edition."}</p>
      <form onSubmit={handleSubmit(run)} className="mt-8 space-y-5" noValidate>
        {formError && <p className="border border-[var(--error)] p-4 text-sm text-[var(--error)]" role="alert">{formError}</p>}
        {isRegister && <label className="block"><span className="label">Name</span><input {...register("name")} className="input" autoComplete="name" /><span className="field-error">{errors.name?.message}</span></label>}
        <label className="block"><span className="label">Email</span><input {...register("email")} type="email" className="input" autoComplete="email" inputMode="email" /><span className="field-error">{errors.email?.message}</span></label>
        <label className="block"><span className="label">Password</span><input {...register("password")} type="password" className="input" autoComplete={isRegister ? "new-password" : "current-password"} /><span className="field-error">{errors.password?.message}</span></label>
        {isRegister && <label className="block"><span className="label">Confirm password</span><input {...register("confirm")} type="password" className="input" autoComplete="new-password" /><span className="field-error">{errors.confirm?.message}</span></label>}
        <button className="button button-primary w-full" disabled={busy}>{busy && <BookLoader size="sm" label="Signing in" />}{busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}{!busy && <ArrowRight size={16} />}</button>
      </form>
      <div className="mt-7 space-y-2 text-center text-sm muted">
        {mode === "login" && <p>New to MagentaPress? <Link href={`/register?next=${encodeURIComponent(destination)}`} className="text-action">Create an account</Link></p>}
        {isRegister && <p>Already have an account? <Link href={`/login?next=${encodeURIComponent(destination)}`} className="text-action">Sign in</Link></p>}
      </div>
    </div>
  </div>;
}

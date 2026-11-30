"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight } from "lucide-react";
import { useStore } from "@/components/StoreProvider";

const loginSchema = z.object({ email: z.string().email("Enter a valid email address."), password: z.string().min(8, "Password must contain at least 8 characters.") });
const resetSchema = loginSchema.extend({ password: z.string() });
const registerSchema = loginSchema.extend({ name: z.string().trim().min(2, "Enter your name."), confirm: z.string() }).refine(data => data.password === data.confirm, { message: "Passwords do not match.", path: ["confirm"] });
type Values = { email: string; password: string; name?: string; confirm?: string };

export function AuthForm({ mode, next = "/account" }: { mode: "login" | "register" | "reset"; next?: string }) {
  const { signIn, register: createAccount, googleSignIn, resetPassword, user, mode: dataMode } = useStore();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [formError, setFormError] = useState("");
  const isRegister = mode === "register";
  const { register, handleSubmit, formState: { errors } } = useForm<Values>({ resolver: zodResolver(mode === "reset" ? resetSchema : isRegister ? registerSchema : loginSchema), defaultValues: { email: "", password: "", name: "", confirm: "" } });
  const destination = next.startsWith("/") && !next.startsWith("//") ? next : "/account";
  const run = async (values: Values) => {
    setBusy(true); setFormError("");
    try {
      if (mode === "reset") { await resetPassword(values.email); setResetSent(true); return; }
      if (isRegister) await createAccount(values.name || "Reader", values.email, values.password);
      else await signIn(values.email, values.password);
      router.push(destination);
    } catch (error) { setFormError(error instanceof Error ? error.message.replace(/^Firebase:\s*/, "") : "Authentication could not be completed."); }
    finally { setBusy(false); }
  };
  if (user && mode !== "reset") return <div className="narrow-shell section-space text-center"><p className="eyebrow muted">Already signed in</p><h1 className="editorial-title mt-4 text-5xl">Welcome back.</h1><p className="mt-4 muted">{user.email}</p><Link href={destination} className="button button-primary mt-7">Continue<ArrowRight size={16} /></Link></div>;
  return <div className="shell section-space">
    <div className="mx-auto max-w-md">
      <p className="eyebrow text-action">MagentaPress account</p>
      <h1 className="editorial-title mt-4 text-5xl">{mode === "login" ? "Welcome back." : isRegister ? "Create your account." : "Reset your password."}</h1>
      <p className="mt-4 text-sm muted">{mode === "login" ? "Access your orders, addresses, wishlist and digital library." : isRegister ? "One account for every order and edition." : "Enter your email and we’ll send password reset instructions."}</p>
      {resetSent ? <div className="mt-8 border border-[var(--success)] p-6"><h2 className="font-editorial text-3xl">Check your inbox.</h2><p className="mt-3 text-sm muted">If the account exists, password reset instructions have been requested through Firebase Authentication.</p><Link href="/login" className="button button-secondary mt-5">Back to sign in</Link></div> : <>
        <form onSubmit={handleSubmit(run)} className="mt-8 space-y-5" noValidate>
          {formError && <p className="border border-[var(--error)] p-4 text-sm text-[var(--error)]" role="alert">{formError}</p>}
          {isRegister && <label className="block"><span className="label">Name</span><input {...register("name")} className="input" autoComplete="name" /><span className="field-error">{errors.name?.message}</span></label>}
          <label className="block"><span className="label">Email</span><input {...register("email")} type="email" className="input" autoComplete="email" inputMode="email" /><span className="field-error">{errors.email?.message}</span></label>
          {mode !== "reset" && <label className="block"><span className="label">Password</span><input {...register("password")} type="password" className="input" autoComplete={isRegister ? "new-password" : "current-password"} /><span className="field-error">{errors.password?.message}</span></label>}
          {isRegister && <label className="block"><span className="label">Confirm password</span><input {...register("confirm")} type="password" className="input" autoComplete="new-password" /><span className="field-error">{errors.confirm?.message}</span></label>}
          <button className="button button-primary w-full" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Sign in" : isRegister ? "Create account" : "Send reset link"}<ArrowRight size={16} /></button>
        </form>
        {mode !== "reset" && <>
          <div className="my-6 flex items-center gap-4 text-xs muted"><span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" /></div>
          <button
            type="button"
            className="button button-secondary w-full"
            onClick={async () => { setBusy(true); setFormError(""); try { await googleSignIn(); router.push(destination); } catch (error) { setFormError(error instanceof Error ? error.message : "Google sign-in failed"); } finally { setBusy(false); } }}
            disabled={busy || dataMode === "preview"}
            title={dataMode === "preview" ? "Configure Firebase Authentication to enable Google sign-in" : undefined}
          >Continue with Google</button>
        </>}
      </>}
      <div className="mt-7 space-y-2 text-center text-sm muted">
        {mode === "login" && <><Link href="/forgot-password" className="block min-h-11 py-3 hover:text-action">Forgot your password?</Link><p>New to MagentaPress? <Link href={`/register?next=${encodeURIComponent(destination)}`} className="text-action">Create an account</Link></p></>}
        {isRegister && <p>Already have an account? <Link href={`/login?next=${encodeURIComponent(destination)}`} className="text-action">Sign in</Link></p>}
        {mode === "reset" && <Link href="/login" className="text-action">Back to sign in</Link>}
      </div>
      {process.env.NEXT_PUBLIC_DATA_MODE === "preview" && <p className="mt-8 border-t border-line pt-5 text-center text-xs muted">Preview accounts and data are stored only in this browser. Reset and social sign-in are disabled in preview.</p>}
    </div>
  </div>;
}

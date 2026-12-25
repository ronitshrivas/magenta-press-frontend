"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, MailCheck } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { BookLoader } from "@/components/BookLoader";

function friendlyForgotError(err: unknown): string {
  if (err instanceof ApiError) {
    const raw = err.message.toLowerCase();
    if (
      err.status === 404 ||
      raw.includes("not found") ||
      raw.includes("does not exist") ||
      raw.includes("no account") ||
      raw.includes("no user") ||
      raw.includes("unknown email")
    ) {
      return "No account exists with this email address.";
    }
    return err.message;
  }
  return "Could not process your request right now. Please try again.";
}

export default function ForgotPasswordClient() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError("Enter a valid email address.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await api.post("auth/forgot-password", { email: trimmed });
      setSubmitted(true);
    } catch (err) {
      setError(friendlyForgotError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="w-full px-4 py-10 sm:px-6 sm:py-16">
      <div className="mx-auto w-full max-w-md min-w-0">
        <Link
          href="/login"
          className="inline-flex min-h-10 items-center gap-2 text-sm muted transition-colors hover:text-action"
        >
          <ArrowLeft size={15} className="shrink-0" />
          <span>Back to sign in</span>
        </Link>

        <section className="mt-5 w-full min-w-0 border border-line bg-paper p-5 sm:p-8">
          <p className="eyebrow text-action">Account recovery</p>
          <h1 className="type-section mt-3">Forgot password?</h1>

          {submitted ? (
            <div className="mt-6 space-y-5" role="status">
              <div className="flex items-start gap-3 border border-line bg-surface p-4 sm:p-5">
                <MailCheck size={20} className="mt-0.5 shrink-0 text-action" aria-hidden="true" />
                <p className="min-w-0 text-[15px] leading-relaxed muted">
                  If an account exists for{" "}
                  <strong className="break-all font-medium text-ink">{email.trim()}</strong>, we have
                  sent a password reset link to your inbox. Please open the link in that email to
                  choose a new password.
                </p>
              </div>
              <p className="text-xs leading-5 muted">
                Didn’t receive it? Check your spam or promotions folder, or wait a moment before requesting another link.
              </p>
              <Link href="/login" className="button button-primary w-full">
                Return to sign in
              </Link>
            </div>
          ) : (
            <>
              <p className="mt-3 text-[15px] leading-relaxed muted">
                Enter your account email address and we will email you a secure link to reset your password.
              </p>
              <form onSubmit={event => void submit(event)} className="mt-6 space-y-5" noValidate>
                {error && (
                  <p
                    className="break-words border border-[#d5a3a9] bg-[#fae9e9] px-3.5 py-3 text-sm leading-5 text-[#9c2633]"
                    role="alert"
                  >
                    {error}
                  </p>
                )}
                <label className="block min-w-0">
                  <span className="label">Email address</span>
                  <input
                    className="input min-w-0"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    maxLength={256}
                    required
                    value={email}
                    onChange={event => {
                      setEmail(event.target.value);
                      if (error) setError("");
                    }}
                    placeholder="you@example.com"
                  />
                </label>
                <button className="button button-primary w-full" disabled={busy} type="submit">
                  {busy && <BookLoader size="sm" label="Sending reset link" />}
                  {busy ? "Sending…" : "Send reset link"}
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </main>
  );
}

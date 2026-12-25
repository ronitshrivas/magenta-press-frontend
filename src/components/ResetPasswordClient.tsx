"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { BookLoader } from "@/components/BookLoader";

export default function ResetPasswordClient() {
  const searchParams = useSearchParams();
  // Read reset token silently from the email link — never rendered or echoed in the UI.
  const [token] = useState(() => (searchParams.get("token") || "").trim());
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (done && typeof window !== "undefined") {
      window.history.replaceState({}, "", "/reset-password");
    }
  }, [done]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!token) {
      setError("This password reset link is missing or expired. Please request a new one.");
      return;
    }
    if (newPassword.length < 8 || newPassword.length > 128) {
      setError("Password must be between 8 and 128 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await api.post("auth/reset-password", { token, newPassword });
      setDone(true);
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "This reset link is invalid or has expired. Please request a new one."
      );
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
          <h1 className="type-section mt-3">Reset password</h1>

          {done ? (
            <div className="mt-6 space-y-5" role="status">
              <div className="flex items-start gap-3 border border-line bg-surface p-4 sm:p-5">
                <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-[var(--success)]" aria-hidden="true" />
                <p className="min-w-0 text-[15px] leading-relaxed muted">
                  Your password has been updated and previous sessions were signed out. Sign in with your new password to continue.
                </p>
              </div>
              <Link href="/login" className="button button-primary w-full">
                Sign in
              </Link>
            </div>
          ) : !token ? (
            <div className="mt-6 space-y-5">
              <div className="flex items-start gap-3 border border-[#d5a3a9] bg-[#fae9e9] p-4 text-sm leading-5 text-[#9c2633]" role="alert">
                <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                <p>
                  This password reset link is missing or invalid. Please open the link sent to your email address or request a new one.
                </p>
              </div>
              <Link href="/forgot-password" className="button button-primary w-full">
                Request a new reset link
              </Link>
            </div>
          ) : (
            <>
              <p className="mt-3 text-[15px] leading-relaxed muted">
                Choose a new password of at least 8 characters. All existing sessions will be signed out after the change.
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
                  <span className="label">New password</span>
                  <div className="relative">
                    <input
                      className="input min-w-0 pr-12"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      minLength={8}
                      maxLength={128}
                      required
                      value={newPassword}
                      onChange={event => setNewPassword(event.target.value)}
                      placeholder="At least 8 characters"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(value => !value)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-1 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center text-muted hover:text-action"
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </label>

                <label className="block min-w-0">
                  <span className="label">Confirm new password</span>
                  <input
                    className="input min-w-0"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={128}
                    required
                    value={confirmPassword}
                    onChange={event => setConfirmPassword(event.target.value)}
                    placeholder="Re-enter your new password"
                  />
                </label>

                <button className="button button-primary w-full" disabled={busy} type="submit">
                  {busy && <BookLoader size="sm" label="Resetting password" />}
                  {busy ? "Updating…" : "Update password"}
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </main>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, LogOut, ShieldCheck } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { BookLoader } from "@/components/BookLoader";
import { api, ApiError } from "@/lib/api";
import type { OtpVerifiedResponse } from "@/types";

export default function SettingsPage() {
  const { user, updateProfile, logout, notify } = useStore();
  const router = useRouter();

  // Editable profile (PATCH /api/auth/me)
  const [displayName, setDisplayName] = useState(user?.displayName || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [savingProfile, setSavingProfile] = useState(false);

  // Local communication preferences
  const [newsletter, setNewsletter] = useState(false);
  const [orderEmails, setOrderEmails] = useState(true);

  // OTP verification (POST /api/auth/request-otp & POST /api/auth/verify-otp)
  const [otpRequested, setOtpRequested] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpBusy, setOtpBusy] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);

  // Password change (POST /api/auth/change-password)
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [changing, setChanging] = useState(false);

  useEffect(() => {
    setDisplayName(user?.displayName || "");
    setPhone(user?.phone || "");
  }, [user?.displayName, user?.phone]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("magentapress-preferences");
      if (saved) {
        const value = JSON.parse(saved) as { newsletter?: boolean; orderEmails?: boolean };
        setNewsletter(Boolean(value.newsletter));
        setOrderEmails(value.orderEmails !== false);
      }
    } catch { /* storage unavailable */ }
  }, []);

  const saveProfile = async () => {
    const trimmedName = displayName.trim();
    const trimmedPhone = phone.trim();
    if (!trimmedName || trimmedName.length > 120) {
      notify("Enter a valid display name (up to 120 characters).", "error");
      return;
    }
    if (trimmedPhone && trimmedPhone.length > 30) {
      notify("Phone number must be 30 characters or fewer.", "error");
      return;
    }
    setSavingProfile(true);
    try {
      await updateProfile({ displayName: trimmedName, phone: trimmedPhone || undefined });
    } catch (error) {
      notify(error instanceof ApiError ? error.message : "Profile could not be updated.", "error");
    } finally {
      setSavingProfile(false);
    }
  };

  const requestOtp = async () => {
    if (!user?.email) return;
    setOtpBusy(true);
    setOtpVerified(false);
    try {
      await api.post("auth/request-otp", { email: user.email, purpose: "verify_email" });
      setOtpRequested(true);
      notify("A 6-digit verification code has been sent to your email.", "info");
    } catch (error) {
      notify(error instanceof ApiError ? error.message : "Could not send verification code.", "error");
    } finally {
      setOtpBusy(false);
    }
  };

  const verifyOtp = async () => {
    if (!user?.email) return;
    if (!/^[0-9]{6}$/.test(otpCode.trim())) {
      notify("Enter the 6-digit code sent to your email.", "error");
      return;
    }
    setOtpBusy(true);
    try {
      const result = await api.post<OtpVerifiedResponse>("auth/verify-otp", {
        email: user.email,
        purpose: "verify_email",
        code: otpCode.trim()
      });
      if (result.verified) {
        setOtpVerified(true);
        setOtpCode("");
        notify("Email verified successfully.");
      } else {
        notify("Verification code was not accepted.", "error");
      }
    } catch (error) {
      notify(error instanceof ApiError ? error.message : "Verification code is invalid or expired.", "error");
    } finally {
      setOtpBusy(false);
    }
  };

  const changePassword = async () => {
    if (newPassword.length < 8 || newPassword.length > 128) {
      notify("The new password must be between 8 and 128 characters.", "error");
      return;
    }
    setChanging(true);
    try {
      await api.post("auth/change-password", { currentPassword, newPassword });
      notify("Password changed. Please sign in again on your devices.", "info");
      await logout();
      router.push("/login");
    } catch (error) {
      notify(error instanceof ApiError ? error.message : "Password could not be changed.", "error");
    } finally {
      setChanging(false);
    }
  };

  return (
    <section className="account-settings">
      <p className="eyebrow muted">Preferences & security</p>
      <h2 className="type-section mt-3">Account settings</h2>

      {/* Editable Profile */}
      <form className="mt-8 border-y border-line py-6" onSubmit={event => { event.preventDefault(); void saveProfile(); }}>
        <h3 className="font-medium">Profile</h3>
        <p className="mt-1 text-sm muted">Update how your name and phone number appear on orders and comments.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="label">Full name</span>
            <input className="input" maxLength={120} required value={displayName} onChange={event => setDisplayName(event.target.value)} />
          </label>
          <label className="block">
            <span className="label">Phone</span>
            <input className="input" type="tel" maxLength={30} value={phone} onChange={event => setPhone(event.target.value)} placeholder="+91…" />
          </label>
        </div>
        <dl className="mt-5 grid max-w-xl gap-4 text-sm sm:grid-cols-2">
          <div><dt className="muted">Email</dt><dd className="mt-1 break-all">{user?.email}</dd></div>
          <div><dt className="muted">Role</dt><dd className="mt-1 capitalize">{user?.role?.replaceAll("_", " ") || "Customer"}</dd></div>
        </dl>
        <button className="button button-primary mt-5" disabled={savingProfile} type="submit">
          {savingProfile && <BookLoader size="sm" label="Saving profile" />}
          {savingProfile ? "Saving…" : "Save profile"}
        </button>
      </form>

      {/* Email Verification (OTP) */}
      <div className="border-b border-line py-6">
        <h3 className="flex items-center gap-2 font-medium"><ShieldCheck size={17} className="text-action" />Email verification</h3>
        <p className="mt-2 text-sm muted">Verify your email address with a one-time 6-digit code.</p>
        {otpVerified ? (
          <p className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-[var(--success)]" role="status">
            <CheckCircle2 size={17} />Email verified
          </p>
        ) : (
          <div className="mt-4 space-y-4">
            <button type="button" className="button button-secondary" disabled={otpBusy} onClick={() => void requestOtp()}>
              {otpBusy && !otpRequested && <BookLoader size="sm" label="Sending code" />}
              {otpRequested ? "Resend 6-digit code" : "Send verification code"}
            </button>
            {otpRequested && (
              <form className="flex max-w-sm flex-wrap items-end gap-2.5" onSubmit={event => { event.preventDefault(); void verifyOtp(); }}>
                <label className="min-w-0 flex-1">
                  <span className="label">6-digit code</span>
                  <input
                    className="input font-mono tracking-[0.25em]"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    pattern="[0-9]{6}"
                    value={otpCode}
                    onChange={event => setOtpCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="000000"
                    required
                  />
                </label>
                <button className="button button-primary shrink-0" disabled={otpBusy || otpCode.length !== 6} type="submit">
                  {otpBusy ? "Verifying…" : "Verify"}
                </button>
              </form>
            )}
          </div>
        )}
      </div>

      {/* Communication Preferences */}
      <form className="border-b border-line py-6" onSubmit={event => { event.preventDefault(); localStorage.setItem("magentapress-preferences", JSON.stringify({ newsletter, orderEmails })); notify("Preferences saved in this browser.", "success"); }}>
        <h3 className="font-medium">Communication</h3>
        <label className="mt-4 flex min-h-11 cursor-pointer items-center gap-3 text-sm"><input type="checkbox" checked={newsletter} onChange={event => setNewsletter(event.target.checked)} className="h-4 w-4 accent-[var(--action)]" />Occasional new-title announcements</label>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm"><input type="checkbox" checked={orderEmails} onChange={event => setOrderEmails(event.target.checked)} className="h-4 w-4 accent-[var(--action)]" />Order and delivery emails</label>
        <p className="mt-2 text-xs muted">This preference panel is browser-local.</p>
        <button className="button button-secondary mt-4" type="submit">Save preferences</button>
      </form>

      {/* Password */}
      <form className="border-b border-line py-6" onSubmit={event => { event.preventDefault(); void changePassword(); }}>
        <h3 className="font-medium">Password</h3>
        <p className="mt-2 text-sm muted">Changing your password signs out every session on every device.</p>
        <div className="mt-4 grid max-w-md gap-4">
          <label className="block"><span className="label">Current password</span><input className="input" type="password" autoComplete="current-password" value={currentPassword} onChange={event => setCurrentPassword(event.target.value)} required /></label>
          <label className="block"><span className="label">New password</span><input className="input" type="password" autoComplete="new-password" value={newPassword} onChange={event => setNewPassword(event.target.value)} required minLength={8} maxLength={128} /></label>
        </div>
        <button className="button button-secondary mt-4" disabled={changing} type="submit">{changing ? "Updating…" : "Change password"}</button>
      </form>

      {/* Session */}
      <div className="py-6">
        <h3 className="font-medium">Session</h3>
        <p className="mt-2 text-sm muted">Sign out on this device. Your account remains unchanged.</p>
        <button className="button button-secondary mt-4" type="button" onClick={async () => { await logout(); router.push("/"); }}><LogOut size={16} />Sign out</button>
      </div>
    </section>
  );
}

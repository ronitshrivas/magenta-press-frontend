"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { useForm, type UseFormRegisterReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, ArrowRight, Eye, EyeOff, MailCheck } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { BookLoader } from "@/components/BookLoader";
import { OtpInput } from "@/components/OtpInput";
import { api, ApiError } from "@/lib/api";
import type { OtpVerifiedResponse } from "@/types";

const REGISTER_OTP_PURPOSE = "register";
const OTP_RESEND_SECONDS = 60;
let initializedGoogleClientId: string | undefined;
let googleCredentialHandler: ((credential: string) => Promise<void>) | undefined;

const makeSchema = (isRegister: boolean) =>
  z.object({
    email: z.string().email("Enter a valid email address."),
    password: z.string().min(8, "Password must contain at least 8 characters."),
    name: z.string().optional(),
    confirm: z.string().optional(),
  }).superRefine((data, context) => {
    if (!isRegister) return;
    if (!data.name || data.name.trim().length < 2) {
      context.addIssue({
        code: "custom",
        message: "Enter your name.",
        path: ["name"],
      });
    }
    if (data.password !== data.confirm) {
      context.addIssue({
        code: "custom",
        message: "Passwords do not match.",
        path: ["confirm"],
      });
    }
  });

type Values = z.infer<ReturnType<typeof makeSchema>>;

type GoogleIdentity = {
  accounts: {
    id: {
      initialize: (options: {
        client_id: string;
        callback: (response: { credential?: string }) => void;
      }) => void;
      renderButton: (parent: HTMLElement, options: Record<string, string | number>) => void;
    };
  };
};

type AuthFormProps = {
  mode: "login" | "register";
  next?: string;
  /** Supply your actual password recovery route when available. */
  forgotPasswordHref?: string;
};

function getDestination(next: string): string {
  if (
    !next.startsWith("/") ||
    next.startsWith("//") ||
    next.includes("\\") ||
    /[\u0000-\u001f\u007f]/.test(next)
  ) {
    return "/account";
  }
  return next;
}

function PasswordField({
  label,
  id,
  placeholder,
  autoComplete,
  registration,
  error,
  action,
}: {
  label: string;
  id: string;
  placeholder: string;
  autoComplete: "new-password" | "current-password";
  registration: UseFormRegisterReturn;
  error?: string;
  action?: React.ReactNode;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="mp-auth-field">
      <div className="mp-auth-field-heading">
        <label className="mp-auth-label" htmlFor={id}>{label}</label>
        {action}
      </div>
      <div className="mp-auth-password-wrap">
        <input
          {...registration}
          id={id}
          className="mp-auth-input mp-auth-password-input"
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        <button
          type="button"
          className="mp-auth-eye"
          aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`}
          aria-controls={id}
          onClick={() => setVisible(previous => !previous)}
        >
          {visible ? (
            <EyeOff size={20} strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <Eye size={20} strokeWidth={1.75} aria-hidden="true" />
          )}
        </button>
      </div>
      {error && <p id={`${id}-error`} className="mp-auth-error" role="alert">{error}</p>}
    </div>
  );
}

export function AuthForm({
  mode,
  next = "/account",
  forgotPasswordHref,
}: AuthFormProps) {
  const { signIn, signInWithGoogle, register: createAccount, user } = useStore();
  const router = useRouter();
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [googleReady, setGoogleReady] = useState(false);
  const [formError, setFormError] = useState("");
  const googleButton = useRef<HTMLDivElement>(null);
  const googleBusy = useRef(false);
  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim();
  const [otpStep, setOtpStep] = useState(false);
  const [pendingValues, setPendingValues] = useState<{ name: string; email: string; password: string } | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const [otpError, setOtpError] = useState("");
  const [otpBusy, setOtpBusy] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  const isRegister = mode === "register";
  const schema = useMemo(() => makeSchema(isRegister), [isRegister]);
  const { register, handleSubmit, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "", name: "", confirm: "" },
  });

  useEffect(() => {
    if (!otpStep || resendIn <= 0) return;
    const timer = window.setTimeout(() => setResendIn(seconds => Math.max(0, seconds - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [otpStep, resendIn]);

  const destination = getDestination(next);
  const switchHref = `${isRegister ? "/login" : "/register"}?next=${encodeURIComponent(destination)}`;

  useEffect(() => {
    if (!googleReady || !googleClientId || !googleButton.current) return;
    const google = (window as Window & { google?: GoogleIdentity }).google;
    if (!google) return;
    const handleCredential = async (credential: string) => {
      if (googleBusy.current) return;
      googleBusy.current = true;
      setBusy(true);
      setFormError("");
      try {
        await signInWithGoogle(credential);
        router.push(destination);
        router.refresh();
      } catch (error) {
        const message = error instanceof Error ? error.message : "Google sign-in could not be completed.";
        setFormError(message === "Google Sign-In is not configured."
          ? "Google sign-in is temporarily unavailable. Please continue with email."
          : message);
      } finally {
        googleBusy.current = false;
        setBusy(false);
      }
    };
    googleCredentialHandler = handleCredential;
    if (initializedGoogleClientId !== googleClientId) {
      google.accounts.id.initialize({
        client_id: googleClientId,
        callback: ({ credential }) => {
          if (credential) void googleCredentialHandler?.(credential);
        },
      });
      initializedGoogleClientId = googleClientId;
    }
    return () => {
      if (googleCredentialHandler === handleCredential) googleCredentialHandler = undefined;
    };
  }, [googleClientId, googleReady, signInWithGoogle, router, destination, otpStep]);

  useEffect(() => {
    const container = googleButton.current;
    const google = (window as Window & { google?: GoogleIdentity }).google;
    if (!googleReady || !googleClientId || !container || !google || otpStep) return;

    // Google renders a fixed-width iframe. Recreate it only when its available width changes.
    let renderedWidth = 0;
    const observer = new ResizeObserver(([entry]) => {
      const width = Math.min(400, Math.floor(entry.contentRect.width));
      if (width <= 0 || width === renderedWidth) return;
      renderedWidth = width;
      container.replaceChildren();
      google.accounts.id.renderButton(container, {
        type: "standard",
        text: "continue_with",
        theme: "outline",
        size: "large",
        shape: "rectangular",
        width,
      });
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [googleClientId, googleReady, otpStep]);

  const requestSignupOtp = async (email: string) => {
    await api.post("auth/request-otp", { email, purpose: REGISTER_OTP_PURPOSE });
    setResendIn(OTP_RESEND_SECONDS);
  };

  const run = async (values: Values) => {
    if (busy) return;
    setBusy(true);
    setFormError("");

    try {
      if (isRegister) {
        const cleanEmail = values.email.trim();
        const cleanName = values.name?.trim() || "Reader";
        await requestSignupOtp(cleanEmail);
        setPendingValues({ name: cleanName, email: cleanEmail, password: values.password });
        setOtpCode("");
        setOtpError("");
        setOtpStep(true);
        return;
      }
      await signIn(values.email.trim(), values.password);
      router.push(destination);
      router.refresh();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Authentication could not be completed.");
    } finally {
      setBusy(false);
    }
  };

  const verifyAndCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!pendingValues || otpBusy) return;
    if (!/^[0-9]{6}$/.test(otpCode)) {
      setOtpError("Enter the 6-digit verification code sent to your email.");
      return;
    }
    setOtpBusy(true);
    setOtpError("");
    try {
      const check = await api.post<OtpVerifiedResponse>("auth/verify-otp", {
        email: pendingValues.email,
        purpose: REGISTER_OTP_PURPOSE,
        code: otpCode,
      });
      if (!check.verified) {
        setOtpError("Invalid or expired code. Please try again.");
        return;
      }
      await createAccount(pendingValues.name, pendingValues.email, pendingValues.password);
      router.push(destination);
      router.refresh();
    } catch (error) {
      setOtpError(
        error instanceof ApiError ? error.message : "Verification failed. Please check the code and try again."
      );
    } finally {
      setOtpBusy(false);
    }
  };

  const resendOtp = async () => {
    if (!pendingValues || resendIn > 0 || otpBusy) return;
    setOtpBusy(true);
    setOtpError("");
    try {
      await requestSignupOtp(pendingValues.email);
      setOtpCode("");
    } catch (error) {
      setOtpError(error instanceof ApiError ? error.message : "Could not resend code. Please wait and try again.");
    } finally {
      setOtpBusy(false);
    }
  };

  const formattedCountdown = `${Math.floor(resendIn / 60)}:${String(resendIn % 60).padStart(2, "0")}`;

  const heading = otpStep ? "Verify your email" : isRegister && !user ? "Create an account" : "Welcome back";

  return (
    <div className="press">
      <section className="reader-auth press-section" aria-labelledby={id + "-title"}>
        <div className="land" />
        <div className="wrap auth-duo">
          <div>
            <div className="auth-heading">
              <p className="eyebrow">Your Magenta Press account</p>
              <h1 id={id + "-title"}>{heading}</h1>
              <p>{user ? user.email : otpStep ? "Complete your registration." : isRegister
                ? "Save your favourite titles and build your reading list."
                : "Your books, orders and reading list in one place."}</p>
            </div>
          {user ? (
            <Link href={destination} className="btn primary mp-auth-primary mp-auth-continue">
              Continue <ArrowRight size={18} aria-hidden="true" />
            </Link>
          ) : otpStep && pendingValues ? (
            <div className="space-y-6">
              <button
                type="button"
                onClick={() => { setOtpStep(false); setOtpCode(""); setOtpError(""); }}
                className="inline-flex min-h-9 items-center gap-1.5 text-sm font-medium text-[#990b50] hover:underline"
              >
                <ArrowLeft size={15} aria-hidden="true" />
                <span>Change email</span>
              </button>

              <div className="flex items-start gap-3 rounded-md border border-[#d0c6b6] bg-[#eee3d2]/55 p-4">
                <MailCheck size={20} className="mt-0.5 shrink-0 text-[#990b50]" aria-hidden="true" />
                <p className="min-w-0 text-sm leading-relaxed text-[#4f463d]">
                  We sent a 6-digit verification code to{" "}
                  <strong className="break-all font-semibold text-[#242019]">{pendingValues.email}</strong>.
                  Enter it below to complete your registration.
                </p>
              </div>

              <form onSubmit={event => void verifyAndCreate(event)} className="space-y-5" noValidate>
                {otpError && (
                  <div className="mp-auth-form-error" role="alert">{otpError}</div>
                )}

                <div className="space-y-2.5">
                  <span className="mp-auth-label block">Verification code</span>
                  <OtpInput
                    value={otpCode}
                    onChange={value => { setOtpCode(value); if (otpError) setOtpError(""); }}
                    disabled={otpBusy}
                    error={Boolean(otpError)}
                  />
                </div>

                <button
                  className="btn primary mp-auth-primary"
                  disabled={otpBusy || otpCode.length !== 6}
                  type="submit"
                >
                  {otpBusy && <BookLoader size="sm" label="Verifying code" />}
                  {otpBusy ? "Verifying…" : "Verify & create account"}
                </button>
              </form>

              <div className="border-t border-[#d0c6b6] pt-4 text-center text-sm text-[#695f55]">
                {resendIn > 0 ? (
                  <p>
                    Didn’t get the code? Resend in{" "}
                    <span className="font-mono font-semibold text-[#242019]">{formattedCountdown}</span>
                  </p>
                ) : (
                  <p>
                    Didn’t get the code?{" "}
                    <button
                      type="button"
                      onClick={() => void resendOtp()}
                      disabled={otpBusy}
                      className="font-semibold text-[#990b50] underline underline-offset-4 hover:text-[#79083e] disabled:opacity-50"
                    >
                      Resend code
                    </button>
                  </p>
                )}
              </div>
            </div>
          ) : (
            <>
              <form className="mp-auth-form" onSubmit={handleSubmit(run)} noValidate aria-busy={busy}>
                {formError && (
                  <div className="mp-auth-form-error" role="alert">{formError}</div>
                )}

                {isRegister && (
                  <div className="mp-auth-field">
                    <label htmlFor={`${id}-name`} className="mp-auth-label">Full name</label>
                    <input
                      {...register("name")}
                      id={`${id}-name`}
                      className="mp-auth-input"
                      type="text"
                      autoComplete="name"
                      placeholder="Your full name"
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? `${id}-name-error` : undefined}
                    />
                    {errors.name && (
                      <p id={`${id}-name-error`} className="mp-auth-error" role="alert">{errors.name.message}</p>
                    )}
                  </div>
                )}

                <div className="mp-auth-field">
                  <label htmlFor={`${id}-email`} className="mp-auth-label">Email address</label>
                  <input
                    {...register("email")}
                    id={`${id}-email`}
                    className="mp-auth-input"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    placeholder="you@example.com"
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? `${id}-email-error` : undefined}
                  />
                  {errors.email && (
                    <p id={`${id}-email-error`} className="mp-auth-error" role="alert">{errors.email.message}</p>
                  )}
                </div>

                <PasswordField
                  key={mode + "-password"}
                  label="Password"
                  id={`${id}-password`}
                  placeholder={isRegister ? "At least 8 characters" : "Enter your password"}
                  autoComplete={isRegister ? "new-password" : "current-password"}
                  registration={register("password")}
                  error={errors.password?.message}
                  action={!isRegister && forgotPasswordHref
                    ? <Link href={forgotPasswordHref} className="link mp-auth-forgot">Forgot password?</Link>
                    : undefined}
                />

                {isRegister && (
                  <PasswordField
                    label="Confirm password"
                    id={`${id}-confirm`}
                    placeholder="Confirm your password"
                    autoComplete="new-password"
                    registration={register("confirm")}
                    error={errors.confirm?.message}
                  />
                )}

                <button className="btn primary mp-auth-primary" disabled={busy} type="submit">
                  {busy && <BookLoader size="sm" label={isRegister ? "Sending verification code" : "Signing in"} />}
                  {busy ? "Please wait…" : isRegister ? "Continue & verify email" : "Sign in"}{!busy && <ArrowRight size={17} />}
                </button>
              </form>

              {googleClientId && <>
                <Script
                  src="https://accounts.google.com/gsi/client"
                  strategy="afterInteractive"
                  onReady={() => setGoogleReady(true)}
                  onError={() => setFormError("Google sign-in could not be loaded. Please try again.")}
                />
                <div className="mp-auth-divider" aria-label="or">
                  <span aria-hidden="true" />
                  <span>or</span>
                  <span aria-hidden="true" />
                </div>
                <div ref={googleButton} className="mp-google-signin" aria-label="Continue with Google" />
              </>}

              <div className="spread auth-links">
                <Link href={switchHref} className="link">{isRegister ? "Sign in instead" : "Create an account"}</Link>
                {isRegister && <Link href="/page/contact-us" className="btn small">Contact support</Link>}
              </div>
            </>
          )}
          </div>
          <div className="auth-collage" aria-hidden="true">
            {["8239", "8141", "8078"].map(book => <span className="cover" key={book}>
              <Image alt="" src={"/assets/editorial/" + book + (book === "8078" ? ".png" : ".jpg")} fill sizes="(max-width:720px) 1px, 22vw" />
            </span>)}
          </div>
        </div>
      </section>
    </div>
  );
}

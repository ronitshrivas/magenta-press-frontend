"use client";

import { useEffect, useId, useMemo, useState } from "react";
import Link from "next/link";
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

// Render login and register in the existing auth layout.

// Self-contained editorial artwork — no image files or extra dependencies.
function BookIllustration({ compact = false }: { compact?: boolean }) {
  return (
    <svg
      viewBox={compact ? "100 75 400 350" : "0 0 600 480"}
      className="mp-auth-book-svg"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
      fill="none"
    >
      {/* A quiet, layered sun and architectural arch. */}
      <path d="M134 299V211a166 166 0 0 1 332 0v88" fill="#E9D9C1" />
      <path d="M147 291v-80a153 153 0 0 1 306 0v80" stroke="#AD836C" strokeWidth="1.1" />
      <path d="M165 291v-80a135 135 0 0 1 270 0v80" stroke="#C4A892" strokeWidth="1.1" />
      <circle cx="300" cy="175" r="67" fill="#D8A66F" />
      <circle cx="300" cy="175" r="79" stroke="#A87563" strokeOpacity=".5" strokeWidth="1" strokeDasharray="2 7" />
      <path d="M175 269 228 215l42 31 44-58 84 81" fill="#B89682" fillOpacity=".66" />
      <path d="m205 269 68-65 44 43 31-22 47 44" fill="#8D6575" fillOpacity=".72" />
      <path d="M175 280c64-34 118-33 178-8 29 12 57 13 82 0v35H175z" fill="#B28F81" />
      <path d="M285 302c69-30 66-40 11-50-24-4-29-12 3-28" stroke="#F5E8D6" strokeWidth="3" strokeLinecap="round" />
      {/* Small, balanced details suggest imagination rather than decoration overload. */}
      <g stroke="#A44766" strokeWidth="1.6" strokeLinecap="round">
        <path d="M112 161v18m-9-9h18M475 149v20m-10-10h20M450 88v14m-7-7h14" />
        <path d="M208 107q7-8 14 0 7-8 14 0M361 129q7-8 14 0 7-8 14 0" />
      </g>
      <g fill="#BC8C50"><circle cx="130" cy="226" r="3"/><circle cx="490" cy="224" r="2.5"/><circle cx="260" cy="74" r="3"/></g>
      {/* Subtle grounded shadow, then a pair of clothbound volumes. */}
      <ellipse cx="299" cy="406" rx="219" ry="18" fill="#664235" fillOpacity=".11"/>
      <g transform="rotate(-4 287 385)">
        <rect x="116" y="365" width="342" height="42" rx="9" fill="#713548"/>
        <path d="M140 371h310v29H140a15 15 0 0 1 0-29Z" fill="#F6E7CF"/>
        <path d="M145 378h291m-291 5h291m-291 5h291m-291 5h291" stroke="#C7A88A" strokeWidth=".8"/>
        <path d="M127 368v36" stroke="#C194A0" strokeWidth="1.2"/>
        <path d="M150 366h296" stroke="#9D5472" strokeWidth="1.7"/>
      </g>
      <g transform="rotate(3 308 354)">
        <rect x="153" y="333" width="298" height="40" rx="8" fill="#B78A48"/>
        <path d="M174 339h269v28H174a14 14 0 0 1 0-28Z" fill="#F8EDD8"/>
        <path d="M181 344h251m-251 5h251m-251 5h251m-251 5h251" stroke="#CAB08C" strokeWidth=".8"/>
        <path d="M166 337v32" stroke="#D6B477" strokeWidth="1.4"/>
      </g>
      {/* Open book — cover, page edges and individually drawn paper folds. */}
      <path d="M94 274c79-25 151-15 206 19 55-34 127-44 206-19l-20 65c-73-15-133-11-186 28-53-39-113-43-186-28Z" fill="#862650" stroke="#6F1F43" strokeWidth="2" strokeLinejoin="round"/>
      <path d="M105 268c77-26 144-12 195 23 51-35 118-49 195-23l-14 62c-73-14-128-11-181 23-53-34-108-37-181-23Z" fill="#DEC5A6" stroke="#A77969" strokeWidth="1.3" strokeLinejoin="round"/>
      <path d="M106 256c77-20 141-5 194 32v59c-52-37-108-43-183-27Z" fill="#FFF4E2" stroke="#AB856F" strokeWidth="1.2" strokeLinejoin="round"/>
      <path d="M494 256c-77-20-141-5-194 32v59c52-37 108-43 183-27Z" fill="#F4E5CE" stroke="#AB856F" strokeWidth="1.2" strokeLinejoin="round"/>
      <path d="M300 291v54" stroke="#A77969" strokeWidth="1.3" strokeLinecap="round"/>
      <g stroke="#AE8B73" strokeWidth="1.1" strokeLinecap="round">
        <path d="M134 274c54-10 103 1 141 25M135 282c54-9 104 2 140 25M138 290c52-7 101 4 137 25M142 298c47-5 96 5 133 24"/>
        <path d="M466 274c-54-10-103 1-141 25M465 282c-54-9-104 2-140 25M462 290c-52-7-101 4-137 25M458 298c-47-5-96 5-133 24"/>
      </g>
      <path d="M357 319c-8 4-16 8-24 13v35l12-11 12 4z" fill="#A22D5B"/>
      <path d="M300 352v13" stroke="#D6A6B2" strokeWidth="2.1" strokeLinecap="round"/>
      {/* Organic bookplate-style foliage. */}
      <g stroke="#7A8060" strokeWidth="2" strokeLinecap="round">
        <path d="M104 347c-5-39-17-66-46-89"/>
        <path d="M497 352c5-40 17-66 46-89"/>
      </g>
      <g fill="#84906F">
        <path d="M91 309c-19-3-33-14-38-31 22 1 35 11 38 31Z"/>
        <path d="M78 288c6-19 4-34-8-46-10 17-7 33 8 46Z"/>
        <path d="M100 331c-18 1-34-6-43-20 20-5 37 1 43 20Z"/>
        <path d="M510 311c19-3 33-14 38-31-22 1-35 11-38 31Z"/>
        <path d="M523 290c-6-19-4-34 8-46 10 17 7 33-8 46Z"/>
        <path d="M501 333c18 1 34-6 43-20-20-5-37 1-43 20Z"/>
      </g>
      <g fill="#B78C6C">
        <path d="M64 269c-17-8-25-20-25-35 17 4 27 16 25 35Z"/>
        <path d="M537 271c17-8 25-20 25-35-17 4-27 16-25 35Z"/>
      </g>
    </svg>
  );
}

function ReflectionQuote() {
  return (
    <figure className="mp-auth-reflection">
      <span className="mp-auth-quote-mark" aria-hidden="true">“</span>
      <blockquote>Watch inner unrest without feeding it; it fades on its own.</blockquote>
      <figcaption><span aria-hidden="true" />Sri M<span aria-hidden="true" /></figcaption>
    </figure>
  );
}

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
}: {
  label: string;
  id: string;
  placeholder: string;
  autoComplete: "new-password" | "current-password";
  registration: UseFormRegisterReturn;
  error?: string;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="mp-auth-field">
      <label className="mp-auth-label" htmlFor={id}>{label}</label>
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
  const { signIn, register: createAccount, user } = useStore();
  const router = useRouter();
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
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

  const heading = user
    ? "Welcome back."
    : otpStep
      ? "Verify your email."
      : isRegister
        ? "Create your account."
        : "Welcome back.";

  return (
    <section
      className={`mp-auth ${isRegister && !user ? "mp-auth--register" : ""}`}
      aria-labelledby={`${id}-title`}
    >
      <style>{AUTH_STYLES}</style>

      <div className="mp-auth-left">
        <div className="mp-auth-content">
          <div className="mp-auth-heading-block">
            <div className="mp-auth-heading-copy">
              <h1 className="mp-auth-heading" id={`${id}-title`}>{heading}</h1>
              {user ? (
                <p className="mp-auth-subtitle mp-auth-email-text">{user.email}</p>
              ) : !isRegister ? (
                <p className="mp-auth-subtitle">Sign in to your Magenta account.</p>
              ) : null}
            </div>

            <div className="mp-auth-mobile-art" aria-hidden="true">
              <BookIllustration compact />
            </div>
          </div>

          {user ? (
            <Link href={destination} className="mp-auth-primary mp-auth-continue">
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
                  className="mp-auth-primary"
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

                {!isRegister && forgotPasswordHref && (
                  <div className="mp-auth-forgot-row">
                    <Link href={forgotPasswordHref} className="mp-auth-text-link">
                      Forgot password?
                    </Link>
                  </div>
                )}

                <button className="mp-auth-primary" disabled={busy} type="submit">
                  {busy && <BookLoader size="sm" label={isRegister ? "Sending verification code" : "Signing in"} />}
                  {busy ? "Please wait…" : isRegister ? "Continue & verify email" : "Sign in"}
                </button>
              </form>

              <div className="mp-auth-switch">
                <p>{isRegister ? "Already have an account?" : "New to Magenta?"}</p>
                <Link href={switchHref} className="mp-auth-secondary">
                  {isRegister ? "Sign in" : "Create an account"}
                </Link>
              </div>
            </>
          )}
        </div>

        <div className="mp-auth-support">
          <Link href="/page/contact-us" className="mp-auth-text-link">Contact support</Link>
        </div>
      </div>

      <aside className="mp-auth-desktop-art" aria-label="A reflection by Sri M">
        <div className="mp-auth-illustration">
          <BookIllustration />
        </div>
        <ReflectionQuote />
      </aside>
    </section>
  );
}

const AUTH_STYLES = `
.mp-auth {
  --mp-bg: #f4eee1;
  --mp-ink: #242019;
  --mp-muted: #695f55;
  --mp-brand: #990b50;
  --mp-brand-hover: #79083e;
  --mp-border: #a79b8b;
  --mp-line: #d0c6b6;
  --mp-error: #9c2633;
  --mp-serif: var(--font-editorial), Georgia, serif;
  --mp-sans: var(--font-sans), system-ui, sans-serif;
  background: var(--mp-bg);
  color: var(--mp-ink);
  min-height: 100vh;
  min-height: 100svh;
  min-height: 100dvh;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  font-family: var(--mp-sans);
  box-sizing: border-box;
  width: 100%;
}
.mp-auth *, .mp-auth *::before, .mp-auth *::after { box-sizing: border-box; }
.mp-auth a { color: inherit; text-decoration: none; }
.mp-auth button, .mp-auth input { font-family: var(--mp-sans); }
.mp-auth a:focus-visible, .mp-auth button:focus-visible {
  outline: 2px solid var(--mp-brand);
  outline-offset: 3px;
}
.mp-auth-left {
  min-width: 0;
  min-height: 100vh;
  min-height: 100svh;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  padding: 0 clamp(20px, 5vw, 40px);
}
.mp-auth-content {
  width: 100%;
  max-width: 420px;
  margin: 0 auto;
  padding: 32px 0 26px;
}
.mp-auth-heading-block {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 100px);
  align-items: center;
  gap: 5px;
  margin-bottom: 26px;
  position: relative;
}
.mp-auth-heading-copy { min-width: 0; position: relative; z-index: 1; }
.mp-auth-heading {
  font-family: var(--mp-serif);
  font-size: var(--type-section);
  font-weight: 400;
  line-height: 1.1;
  letter-spacing: -.025em;
  color: var(--mp-ink);
  margin: 0;
}
.mp-auth-subtitle {
  font-size: var(--type-body);
  line-height: 1.5;
  color: var(--mp-muted);
  margin: 9px 0 0;
}
.mp-auth-email-text { overflow-wrap: anywhere; }
.mp-auth-mobile-art {
  width: 100%;
  height: 112px;
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
}
.mp-auth-book-svg { display: block; width: 100%; height: auto; }
.mp-auth-mobile-art .mp-auth-book-svg { max-height: 100%; }
.mp-auth-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin: 0;
}
.mp-auth-field {
  display: flex;
  flex-direction: column;
  gap: 7px;
  min-width: 0;
}
.mp-auth-label {
  color: var(--mp-ink);
  font-weight: 600;
  font-size: 14px;
  line-height: 1.3;
  margin: 0;
}
.mp-auth-input {
  display: block;
  width: 100%;
  min-width: 0;
  height: 49px;
  margin: 0;
  padding: 0 14px;
  border: 1px solid var(--mp-border);
  border-radius: 6px;
  background: transparent;
  box-shadow: none;
  font-size: 16px;
  line-height: 1.4;
  color: var(--mp-ink);
  appearance: none;
  -webkit-appearance: none;
}
.mp-auth-input::placeholder { color: var(--mp-muted); opacity: 1; }
.mp-auth-input:hover { border-color: #776b5e; }
.mp-auth-input:focus {
  border-color: var(--mp-brand);
  outline: 2px solid var(--mp-brand);
  outline-offset: 1px;
}
.mp-auth-input[aria-invalid="true"] { border-color: var(--mp-error); }
.mp-auth-password-wrap { position: relative; min-width: 0; }
.mp-auth-password-input { padding-right: 52px; }
.mp-auth-eye {
  position: absolute;
  right: 3px;
  top: 50%;
  transform: translateY(-50%);
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--mp-muted);
  padding: 0;
  cursor: pointer;
}
.mp-auth-eye:hover { color: var(--mp-brand); }
.mp-auth-error {
  margin: 0;
  font-size: 12px;
  color: var(--mp-error);
  line-height: 1.4;
}
.mp-auth-form-error {
  padding: 10px 12px;
  border: 1px solid #d5a3a9;
  border-radius: 6px;
  background: #fae9e9;
  color: var(--mp-error);
  font-size: 13px;
  line-height: 1.45;
  overflow-wrap: anywhere;
}
.mp-auth-forgot-row {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  margin-top: -10px;
}
.mp-auth .mp-auth-text-link {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  color: var(--mp-brand);
  font-weight: 500;
  font-size: 13px;
  text-underline-offset: 4px;
}
.mp-auth-text-link:hover { text-decoration: underline; }
.mp-auth .mp-auth-primary, .mp-auth .mp-auth-secondary {
  display: flex;
  width: 100%;
  min-height: 49px;
  align-items: center;
  justify-content: center;
  gap: 9px;
  padding: 11px 16px;
  border: 1px solid var(--mp-brand);
  border-radius: 6px;
  font-family: var(--mp-sans);
  font-size: var(--type-button);
  font-weight: 600;
  line-height: 1.3;
  text-align: center;
  cursor: pointer;
}
.mp-auth .mp-auth-primary {
  background: var(--mp-brand);
  color: #fff;
  margin-top: 3px;
}
.mp-auth-primary:hover:not(:disabled) { background: var(--mp-brand-hover); border-color: var(--mp-brand-hover); }
.mp-auth-primary:disabled { cursor: wait; opacity: .65; }
.mp-auth .mp-auth-secondary { color: var(--mp-brand); background: transparent; }
.mp-auth-secondary:hover { background: #f0dfe7; }
.mp-auth-switch {
  margin-top: 24px;
  border-top: 1px solid var(--mp-line);
  padding-top: 18px;
  text-align: center;
}
.mp-auth-switch p {
  margin: 0 0 12px;
  font-size: 14px;
  line-height: 1.4;
  color: var(--mp-muted);
}
.mp-auth-support {
  flex: 0 0 auto;
  display: flex;
  justify-content: center;
  width: 100%;
  max-width: 420px;
  margin: 0 auto;
  padding: 0 0 max(12px, env(safe-area-inset-bottom));
}
.mp-auth-support .mp-auth-text-link { text-decoration: underline; }
.mp-auth-desktop-art {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0 24px 28px;
  background: var(--mp-bg);
}
.mp-auth-illustration { display: none; }
.mp-auth-reflection {
  width: 100%;
  max-width: 430px;
  margin: 0;
  text-align: center;
  color: #562C3D;
}
.mp-auth-quote-mark {
  display: block;
  font: 400 44px/.75 var(--mp-serif);
  color: #990B50;
}
.mp-auth-reflection blockquote {
  margin: 4px 0 14px;
  font-family: var(--mp-serif);
  font-size: 18px;
  line-height: 1.5;
  font-style: italic;
  font-weight: 400;
}
.mp-auth-reflection figcaption {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  font-family: var(--mp-sans);
  font-size: 11px;
  font-style: normal;
  font-weight: 600;
  letter-spacing: .15em;
  text-transform: uppercase;
  color: #81516B;
}
.mp-auth-reflection figcaption span {
  width: 22px;
  height: 1px;
  background: #BC9BA9;
}
@media (max-width: 959px) {
  .mp-auth,
  .mp-auth-left {
    min-height: 0;
  }
}
@media (min-width: 600px) and (max-width: 959px) {
  .mp-auth-heading-block { grid-template-columns: minmax(0, 1fr) 120px; }
  .mp-auth-content { max-width: 440px; }
}
@media (min-width: 960px) {
  .mp-auth { grid-template-columns: minmax(0, 48fr) minmax(0, 52fr); }
  .mp-auth-left { grid-column: 2; grid-row: 1; }
  .mp-auth-desktop-art { grid-column: 1; grid-row: 1; }
  .mp-auth-left { padding: 0 clamp(36px, 5vw, 92px); }
  .mp-auth-content { max-width: 430px; padding: clamp(80px, 12vh, 140px) 0 22px; }
  .mp-auth-content,
  .mp-auth-support { transform: translateX(-3vw); }
  .mp-auth-heading-block { display: block; margin-bottom: 28px; }
  .mp-auth-heading { font-size: clamp(40px, 3.5vw, 52px); }
  .mp-auth-mobile-art { display: none; }
  .mp-auth-desktop-art {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 14px;
    min-width: 0;
    min-height: 430px;
    height: calc(100vh - 50px);
    height: calc(100dvh - 50px);
    position: relative;
    align-self: start;
    padding: clamp(24px, 4vw, 54px);
    background: #eee3d2;
    border-right: 1px solid #d8c8b5;
  }
  .mp-auth-illustration {
    display: grid;
    place-items: center;
    width: 100%;
    max-width: 580px;
    min-height: 0;
  }
  .mp-auth-illustration .mp-auth-book-svg {
    max-height: min(48vh, 435px);
    width: 100%;
    object-fit: contain;
  }
  .mp-auth-reflection {
    max-width: 410px;
    padding: 0 8px;
  }
  .mp-auth-quote-mark { font-size: 62px; }
  .mp-auth-reflection blockquote {
    font-size: clamp(22px, 2.2vw, 31px);
    line-height: 1.35;
    letter-spacing: -.025em;
    margin-bottom: 19px;
  }
  .mp-auth-reflection figcaption { font-size: 12px; }
  .mp-auth-subtitle { font-size: 15px; }
  .mp-auth-support { padding-bottom: 14px; }
  .mp-auth--register .mp-auth-heading { font-size: clamp(36px, 3vw, 46px); }
  .mp-auth--register .mp-auth-heading-block { margin-bottom: 22px; }
  .mp-auth--register .mp-auth-form { gap: 12px; }
  .mp-auth--register .mp-auth-switch { margin-top: 18px; padding-top: 15px; }
}
@media (min-width: 960px) and (max-height: 820px) {
  .mp-auth-content { padding: 52px 0 10px; }
  .mp-auth-heading-block { margin-bottom: 20px; }
  .mp-auth--register .mp-auth-heading-block { margin-bottom: 15px; }
  .mp-auth--register .mp-auth-heading { font-size: clamp(32px, 3vw, 40px); }
  .mp-auth-form, .mp-auth--register .mp-auth-form { gap: 10px; }
  .mp-auth-field { gap: 5px; }
  .mp-auth-input { height: 46px; }
  .mp-auth .mp-auth-primary, .mp-auth .mp-auth-secondary { min-height: 46px; }
  .mp-auth-switch, .mp-auth--register .mp-auth-switch { margin-top: 16px; padding-top: 12px; }
  .mp-auth-switch p { margin-bottom: 8px; }
  .mp-auth-support { padding-bottom: 5px; }
  .mp-auth-desktop-art { gap: 5px; padding: 20px 25px; }
  .mp-auth-illustration .mp-auth-book-svg { max-height: min(44vh, 360px); }
  .mp-auth-quote-mark { font-size: 48px; }
  .mp-auth-reflection blockquote { font-size: clamp(20px, 2vw, 26px); margin-bottom: 12px; }
}
@media (max-width: 374px) {
  .mp-auth-left { padding-inline: 18px; }
  .mp-auth-heading-block { grid-template-columns: minmax(0, 1fr) 80px; gap: 4px; }
  .mp-auth-mobile-art { height: 104px; }
  .mp-auth-heading { font-size: clamp(32px, 8.6vw, 38px); }
  .mp-auth-content { padding-top: 24px; }
}
@media (prefers-reduced-motion: no-preference) {
  .mp-auth input, .mp-auth button, .mp-auth a {
    transition: border-color .15s ease, background-color .15s ease, color .15s ease;
  }
}
`;

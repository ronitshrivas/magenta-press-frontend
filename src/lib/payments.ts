import { api } from "@/lib/api";
import type { CcAvenueInitiateResponse, PaymentConfig } from "@/types";

export interface CcAvenueFormPayload {
  actionUrl: string;
  fields: Record<string, string>;
}

export type PaymentReturnState =
  | { kind: "success"; message: string }
  | { kind: "aborted"; message: string }
  | { kind: "failed"; message: string }
  | { kind: "pending"; message: string }
  | { kind: "retry"; message: string }
  | null;

const ALLOWED_CCAVENUE_HOSTS = ["ccavenue.com"];

/**
 * Only permit HTTPS form POST redirects to official CCAvenue domains so a malformed
 * or tampered payload can never exfiltrate payment form data to another origin.
 */
export function isCcAvenueUrlAllowed(rawUrl: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:") return false;
  const host = parsed.hostname.toLowerCase();
  if (parsed.username || parsed.password) return false;
  return ALLOWED_CCAVENUE_HOSTS.some(domain => host === domain || host.endsWith(`.${domain}`));
}

/**
 * Resolve the BFF-relative path for initiating a CCAvenue payment for an order.
 * Defaults to `payments/ccavenue/initiate/{orderId}` and enforces the safe prefix.
 */
export function buildCcAvenueInitiationPath(orderId: string, initiatePath?: string | null): string {
  const encodedId = encodeURIComponent(orderId.trim());
  if (!encodedId) throw new Error("Missing order ID for payment.");

  if (initiatePath && initiatePath.includes("{orderId}")) {
    const normalized = initiatePath
      .trim()
      .replace(/^\/+/, "")
      .replace(/^api\//i, "")
      .replace("{orderId}", encodedId);
    if (
      normalized.startsWith("payments/ccavenue/initiate/") &&
      !normalized.includes("..") &&
      !normalized.includes("\\")
    ) {
      return normalized;
    }
  }

  return `payments/ccavenue/initiate/${encodedId}`;
}

/**
 * Normalize backend initiation response into a validated CCAvenue POST action URL and form fields.
 */
export function extractCcAvenueFormPayload(raw: CcAvenueInitiateResponse | null | undefined): CcAvenueFormPayload {
  if (!raw || typeof raw !== "object") {
    throw new Error("Payment gateway returned an empty response.");
  }

  const candidateUrl = [raw.actionUrl, raw.paymentUrl, raw.formAction, raw.endpoint, raw.url]
    .find(value => typeof value === "string" && value.trim().length > 0)?.trim() || "";

  if (!candidateUrl || !isCcAvenueUrlAllowed(candidateUrl)) {
    throw new Error("Payment gateway redirect URL is missing or not permitted.");
  }

  const fields: Record<string, string> = {};
  if (raw.fields && typeof raw.fields === "object" && !Array.isArray(raw.fields)) {
    for (const [key, value] of Object.entries(raw.fields)) {
      if (typeof value === "string" || typeof value === "number") {
        fields[key] = String(value);
      }
    }
  }

  const encRequest = typeof raw.encRequest === "string"
    ? raw.encRequest
    : typeof raw.enc_request === "string"
      ? raw.enc_request
      : fields.encRequest;
  const accessCode = typeof raw.accessCode === "string"
    ? raw.accessCode
    : typeof raw.access_code === "string"
      ? raw.access_code
      : fields.access_code;

  if (encRequest) fields.encRequest = encRequest;
  if (accessCode) fields.access_code = accessCode;

  if (!fields.encRequest || !fields.encRequest.trim()) {
    throw new Error("Encrypted payment payload is missing from the server response.");
  }
  if (!fields.access_code || !fields.access_code.trim()) {
    throw new Error("Payment access code is missing from the server response.");
  }

  return { actionUrl: candidateUrl, fields };
}

/**
 * Submit a validated hidden POST form directly to CCAvenue's hosted payment page.
 */
export function submitCcAvenueForm(payload: CcAvenueFormPayload): void {
  if (!isCcAvenueUrlAllowed(payload.actionUrl)) {
    throw new Error("Blocked redirect to an untrusted payment host.");
  }
  const form = document.createElement("form");
  form.method = "POST";
  form.action = payload.actionUrl;
  form.acceptCharset = "UTF-8";
  form.style.display = "none";

  for (const [name, value] of Object.entries(payload.fields)) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = value;
    form.appendChild(input);
  }

  document.body.appendChild(form);
  form.submit();
}

/**
 * Fetch an encrypted CCAvenue request for `orderId` from the backend and redirect the browser.
 */
export async function startOrderPayment(
  orderId: string,
  config?: PaymentConfig | null
): Promise<void> {
  const path = buildCcAvenueInitiationPath(orderId, config?.ccavenue?.initiatePath);
  const response = await api.get<CcAvenueInitiateResponse>(path);
  const payload = extractCcAvenueFormPayload(response);
  submitCcAvenueForm(payload);
}

/**
 * Map common payment callback query parameters to user-facing banner messages.
 * Display only — actual payment confirmation always comes from the server order record.
 */
export function detectPaymentReturnState(params: {
  payment?: string | null;
  status?: string | null;
}): PaymentReturnState {
  const raw = (params.payment || params.status || "").trim().toLowerCase();
  if (!raw) return null;
  if (raw === "success" || raw === "succeeded" || raw === "paid") {
    return {
      kind: "success",
      message: "Payment returned from CCAvenue. We are confirming the final status with the server below.",
    };
  }
  if (raw === "aborted" || raw === "cancelled" || raw === "canceled") {
    return {
      kind: "aborted",
      message: "Payment was cancelled before completion. Your order is saved so you can retry whenever you are ready.",
    };
  }
  if (raw === "failed" || raw === "failure" || raw === "invalid" || raw === "error") {
    return {
      kind: "failed",
      message: "Payment could not be completed. No charge was confirmed — please retry payment below.",
    };
  }
  if (raw === "retry") {
    return {
      kind: "retry",
      message: "Your order was created, but redirecting to CCAvenue could not start automatically. Click Pay now to continue.",
    };
  }
  if (raw === "pending" || raw === "awaited") {
    return {
      kind: "pending",
      message: "Payment is awaiting confirmation from CCAvenue. Refresh in a moment if the status has not updated yet.",
    };
  }
  return null;
}

export function isCcAvenueActive(config?: PaymentConfig | null): boolean {
  return (config?.provider || "").toLowerCase() === "ccavenue";
}

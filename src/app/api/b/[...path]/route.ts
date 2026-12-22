import { NextRequest, NextResponse } from "next/server";
import {
  ACCESS_COOKIE, API_BASE, REFRESH_COOKIE,
  accessCookieOptions, decodeJwtPayload, jwtExpiring, refreshCookieOptions, refreshTokens
} from "@/lib/server/backend";
import type { AuthResponse } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_PREFIXES = [
  "auth/", "books", "categories", "languages", "content/", "news", "newsletter/", "enquiries",
  "cart", "wishlist", "account/", "checkout", "orders", "downloads/", "admin/", "payments/config"
];
const MUTATION_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
// Routes reachable without a session; everything else requires a valid access token.
// Note: the payment webhook (payments/razorpay/webhook) is called by the gateway directly against
// the backend and is intentionally NOT proxied here; only the public config is exposed.
const PUBLIC_PREFIXES = ["books", "categories", "languages", "content/", "news", "newsletter/", "enquiries", "payments/config"];
const CLIENT_HEADER = "x-mp-client";
const CLIENT_HEADER_VALUE = "mp-web";
const MAX_BODY_BYTES = 1_000_000;
const MAX_UPLOAD_BODY_BYTES = 6 * 1024 * 1024;

// Rate limiting (per server instance): sensitive endpoints get a sliding-window cap per client IP.
// Horizontal scaling should move this to a shared store; the backend remains the final authority.
const RATE_LIMITS: { match: (path: string, method: string) => boolean; limit: number; windowMs: number }[] = [
  { match: (p, m) => m === "POST" && (p === "auth/login" || p === "auth/register"), limit: 10, windowMs: 5 * 60_000 },
  { match: (p, m) => m === "POST" && p === "auth/refresh", limit: 30, windowMs: 5 * 60_000 },
  { match: (p, m) => m === "POST" && p === "auth/change-password", limit: 10, windowMs: 5 * 60_000 },
  { match: (p, m) => m === "POST" && p === "enquiries", limit: 5, windowMs: 15 * 60_000 }
];
const buckets = new Map<string, number[]>();

function rateLimited(ip: string, path: string, method: string): boolean {
  const rule = RATE_LIMITS.find(item => item.match(path, method));
  if (!rule) return false;
  const key = `${ip}:${path}`;
  const now = Date.now();
  const hits = (buckets.get(key) || []).filter(time => now - time < rule.windowMs);
  if (hits.length >= rule.limit) { buckets.set(key, hits); return true; }
  hits.push(now);
  buckets.set(key, hits);
  if (buckets.size > 10_000) buckets.clear();
  return false;
}

function error(status: number, code: string, detail: string) {
  return NextResponse.json({ error: code, detail }, { status });
}

function clientIp(request: NextRequest): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

// Refresh tokens rotate on every use, so concurrent refreshes of the same session
// must share one flight. Flights are keyed by the presented token — never shared
// across sessions.
const refreshFlights = new Map<string, Promise<AuthResponse | null>>();
async function refreshSingleFlight(refreshToken: string): Promise<AuthResponse | null> {
  let flight = refreshFlights.get(refreshToken);
  if (!flight) {
    flight = refreshTokens(refreshToken).finally(() => { refreshFlights.delete(refreshToken); });
    refreshFlights.set(refreshToken, flight);
  }
  return flight;
}

function applyAuthCookies(response: NextResponse, auth: AuthResponse) {
  response.cookies.set(ACCESS_COOKIE, auth.accessToken, accessCookieOptions(auth.accessTokenExpiresAt));
  response.cookies.set(REFRESH_COOKIE, auth.refreshToken, refreshCookieOptions(auth.refreshTokenExpiresAt));
}

function clearAuthCookies(response: NextResponse) {
  response.cookies.set(ACCESS_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  response.cookies.set(REFRESH_COOKIE, "", { httpOnly: true, path: "/api/b", maxAge: 0 });
}

function hasAdminCapability(token: string): boolean {
  const payload = decodeJwtPayload(token);
  if (!payload) return false;
  if (typeof payload.admin_role === "string" && payload.admin_role) return true;
  const capability = payload.capability;
  return Array.isArray(capability) ? capability.length > 0 : typeof capability === "string";
}

async function forward(path: string, request: NextRequest, accessToken: string | undefined, body: BodyInit | undefined) {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = request.headers.get("content-type") || "application/json";
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  const search = request.nextUrl.search;
  return fetch(`${API_BASE}/api/${path}${search}`, {
    method: request.method,
    headers,
    body,
    cache: "no-store",
    signal: AbortSignal.timeout(15_000)
  });
}

async function handler(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const path = (await params).path.join("/");
  if (!ALLOWED_PREFIXES.some(prefix => path === prefix || path.startsWith(prefix))) {
    return error(404, "NOT_FOUND", "Unknown API route.");
  }

  const method = request.method.toUpperCase();
  if (MUTATION_METHODS.has(method) && request.headers.get(CLIENT_HEADER) !== CLIENT_HEADER_VALUE) {
    return error(403, "FORBIDDEN", "Missing client header.");
  }
  if (rateLimited(clientIp(request), path, method)) {
    return error(429, "RATE_LIMITED", "Too many requests. Please wait and try again.");
  }
  const contentLength = Number(request.headers.get("content-length") || 0);
  const bodyLimit = path === "admin/uploads" ? MAX_UPLOAD_BODY_BYTES : MAX_BODY_BYTES;
  if (contentLength > bodyLimit) return error(413, "PAYLOAD_TOO_LARGE", "Request body is too large.");
  const body = MUTATION_METHODS.has(method) ? await request.arrayBuffer() : undefined;

  // ---- Session endpoints: tokens are stored in httpOnly cookies, never exposed to JS. ----
  if (path === "auth/login" || path === "auth/register") {
    let upstream: Response;
    try {
      upstream = await forward(path, request, undefined, body);
    } catch {
      return error(502, "BACKEND_UNREACHABLE", "The MagentaPress API could not be reached.");
    }
    const text = await upstream.text();
    if (!upstream.ok) return passthrough(upstream, text);
    const auth = JSON.parse(text) as AuthResponse;
    const response = NextResponse.json({ user: auth.user });
    applyAuthCookies(response, auth);
    return response;
  }

  if (path === "auth/refresh") {
    const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
    if (!refreshToken) return error(401, "UNAUTHORIZED", "No session.");
    const auth = await refreshSingleFlight(refreshToken);
    if (!auth) {
      const denied = error(401, "UNAUTHORIZED", "Session expired.");
      clearAuthCookies(denied);
      return denied;
    }
    const response = NextResponse.json({ user: auth.user });
    applyAuthCookies(response, auth);
    return response;
  }

  if (path === "auth/logout") {
    const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
    const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
    if (refreshToken && accessToken) {
      await forward(path, request, accessToken, JSON.stringify({ refreshToken })).catch(() => undefined);
    }
    const response = new NextResponse(null, { status: 204 });
    clearAuthCookies(response);
    return response;
  }

  // ---- Everything else: attach the access token, refreshing once when needed. ----
  const isPublic = PUBLIC_PREFIXES.some(prefix => path === prefix || path.startsWith(prefix));
  let accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
  let rotated: AuthResponse | null = null;
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;

  if ((!accessToken || jwtExpiring(accessToken)) && refreshToken) {
    rotated = await refreshSingleFlight(refreshToken);
    if (rotated) accessToken = rotated.accessToken;
  }
  if (!accessToken && !isPublic) return error(401, "UNAUTHORIZED", "Authentication required.");

  if (path.startsWith("admin/") && (!accessToken || !hasAdminCapability(accessToken))) {
    return error(403, "FORBIDDEN", "This account has no administrative capability.");
  }

  let upstream: Response;
  try {
    upstream = await forward(path, request, accessToken, body);
    if (upstream.status === 401 && refreshToken && !rotated) {
      rotated = await refreshSingleFlight(refreshToken);
      if (rotated) upstream = await forward(path, request, rotated.accessToken, body);
    }
  } catch {
    return error(502, "BACKEND_UNREACHABLE", "The MagentaPress API could not be reached.");
  }

  const text = await upstream.text();
  const response = passthrough(upstream, text);
  if (rotated) applyAuthCookies(response, rotated);
  // change-password revokes every session — drop local cookies on success.
  if (path === "auth/change-password" && upstream.ok) clearAuthCookies(response);
  return response;
}

function passthrough(upstream: Response, text: string): NextResponse {
  const contentType = upstream.headers.get("content-type") || "application/json";
  return new NextResponse(text || null, { status: upstream.status, headers: { "Content-Type": contentType } });
}

export { handler as DELETE, handler as GET, handler as PATCH, handler as POST, handler as PUT };

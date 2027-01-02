import "server-only";

import type { AuthResponse } from "@/types";
import { normalizeEnumsFromApi } from "@/lib/wire";

export const API_BASE = (process.env.API_BASE_URL || "http://localhost:5254").replace(/\/$/, "");

export const ACCESS_COOKIE = "mp_access";
export const REFRESH_COOKIE = "mp_refresh";
export const CATALOGUE_TAG = "storefront-catalogue";

const secure = process.env.NODE_ENV === "production";

export function accessCookieOptions(expiresAt: string) {
  return { httpOnly: true, sameSite: "lax" as const, secure, path: "/", expires: new Date(expiresAt) };
}

export function refreshCookieOptions(expiresAt: string) {
  // Refresh tokens are only ever sent to the BFF proxy, never on page navigations.
  return { httpOnly: true, sameSite: "lax" as const, secure, path: "/api/b", expires: new Date(expiresAt) };
}

/** Public, unauthenticated server-side call to the backend (catalogue, content). */
export async function backendPublicFetch<T>(path: string, revalidate = 60): Promise<T> {
  const response = await fetch(`${API_BASE}/api/${path}`, {
    headers: { Accept: "application/json" },
    next: { revalidate, tags: path.startsWith("books?") ? [CATALOGUE_TAG] : [] },
    signal: AbortSignal.timeout(10_000)
  });
  if (!response.ok) throw new Error(`Backend ${response.status} for ${path}`);
  return normalizeEnumsFromApi(await response.json()) as T;
}

/** Direct token refresh against the backend. Returns null when the refresh token is rejected. */
export async function refreshTokens(refreshToken: string): Promise<AuthResponse | null> {
  try {
    const response = await fetch(`${API_BASE}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ refreshToken }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000)
    });
    if (!response.ok) return null;
    return (await response.json()) as AuthResponse;
  } catch {
    return null;
  }
}

/** Decode a JWT payload without verifying the signature (backend remains the authority). */
export function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const part = token.split(".")[1];
    if (!part) return null;
    const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(Buffer.from(base64, "base64").toString("utf8")) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function jwtCapabilities(token: string): string[] {
  const payload = decodeJwtPayload(token);
  if (!payload) return [];
  const claim = payload.capability ?? payload["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"];
  if (Array.isArray(claim)) return claim.map(String);
  if (typeof claim === "string") return [claim];
  return [];
}

export function jwtExpiring(token: string, withinSeconds = 60): boolean {
  const payload = decodeJwtPayload(token);
  const exp = typeof payload?.exp === "number" ? payload.exp : 0;
  return exp * 1000 < Date.now() + withinSeconds * 1000;
}

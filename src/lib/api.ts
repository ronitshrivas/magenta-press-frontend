"use client";

// Browser-side client for the BFF proxy at /api/b/*. Authentication rides on httpOnly
// cookies managed by the proxy; no tokens are ever visible to JavaScript.

import { normalizeEnumsFromApi, serializeEnumsForApi } from "@/lib/wire";

export class ApiError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, detail: string) {
    super(detail || code);
    this.status = status;
    this.code = code;
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const formData = typeof FormData !== "undefined" && body instanceof FormData ? body : undefined;
  let response: Response;
  try {
    response = await fetch(`/api/b/${path}`, {
      method,
      headers: {
        Accept: "application/json",
        "x-mp-client": "mp-web",
        ...(body !== undefined && !formData ? { "Content-Type": "application/json" } : {})
      },
      body: body === undefined ? undefined : formData ?? JSON.stringify(serializeEnumsForApi(body)),
      credentials: "same-origin"
    });
  } catch {
    throw new ApiError(0, "NETWORK", "The server could not be reached. Check your connection and try again.");
  }
  if (response.status === 204) return undefined as T;
  const text = await response.text();
  let parsed: unknown = undefined;
  if (text) {
    try { parsed = JSON.parse(text); } catch { parsed = undefined; }
  }
  if (!response.ok) {
    const problem = parsed as { error?: string; detail?: string; title?: string } | undefined;
    const code = problem?.error || `HTTP_${response.status}`;
    const detail = problem?.detail || problem?.title || "The request could not be completed.";
    throw new ApiError(response.status, code, detail);
  }
  return normalizeEnumsFromApi(parsed) as T;
}

export const api = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, body),
  put: <T>(path: string, body?: unknown) => request<T>("PUT", path, body),
  patch: <T>(path: string, body?: unknown) => request<T>("PATCH", path, body),
  upload: <T>(path: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<T>("POST", path, form);
  },
  delete: <T>(path: string) => request<T>("DELETE", path)
};

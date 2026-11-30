"use client";

import { getClientFirebase } from "@/lib/firebase/client";

export async function adminFetch<T>(path: string, method = "GET", payload?: unknown): Promise<T> {
  const firebase = getClientFirebase();
  const token = await firebase?.auth.currentUser?.getIdToken();
  const response = await fetch(path, { method, headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: payload === undefined ? undefined : JSON.stringify(payload) });
  const body = await response.json() as T & { error?: string };
  if (!response.ok) throw new Error(body.error || "Administrative request failed");
  return body;
}

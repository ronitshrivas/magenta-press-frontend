"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { MotionConfig } from "framer-motion";
import { api } from "@/lib/api";

const SESSION_KEY = "mp_visit_session";

function getSessionId(): string {
  try {
    let existing = sessionStorage.getItem(SESSION_KEY);
    if (!existing) {
      existing = typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      sessionStorage.setItem(SESSION_KEY, existing);
    }
    return existing.slice(0, 100);
  } catch {
    return "anon";
  }
}

function VisitTracker() {
  const pathname = usePathname();
  const lastPath = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin") || pathname.startsWith("/api")) return;
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;

    const referrer = typeof document !== "undefined" && document.referrer ? document.referrer.slice(0, 2048) : undefined;
    void api.post("visits", {
      path: pathname.slice(0, 2048),
      referrer,
      sessionId: getSessionId()
    }).catch(() => undefined);
  }, [pathname]);

  return null;
}

export function ClientRuntime({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
  }, []);
  return (
    <MotionConfig reducedMotion="user">
      <VisitTracker />
      {children}
    </MotionConfig>
  );
}

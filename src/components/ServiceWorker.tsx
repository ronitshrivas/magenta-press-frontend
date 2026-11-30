"use client";

import { useEffect } from "react";
import { MotionConfig } from "framer-motion";

export function ClientRuntime({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
  }, []);
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

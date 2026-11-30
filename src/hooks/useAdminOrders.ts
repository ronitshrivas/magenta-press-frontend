"use client";

import { useEffect, useState } from "react";
import { useStore } from "@/components/StoreProvider";
import { adminFetch } from "@/lib/admin-client";
import type { Order } from "@/types";

export function useAdminOrders() {
  const { orders: ownOrders, mode, role, notify } = useStore();
  const [remote, setRemote] = useState<Order[]>([]);
  const [loading, setLoading] = useState(mode === "firebase");
  useEffect(() => {
    if (mode !== "firebase" || !role) { setLoading(false); return; }
    let active = true;
    adminFetch<Order[]>("/api/admin/orders").then(value => { if (active) setRemote(value); }).catch(error => notify(error.message, "error")).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [mode, role, notify]);
  return { orders: mode === "preview" ? ownOrders : remote, setRemote, loading };
}

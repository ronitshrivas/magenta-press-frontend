"use client";

import { useCallback, useEffect, useState } from "react";
import { useStore } from "@/components/StoreProvider";
import { api } from "@/lib/api";
import type { Order } from "@/types";

export function useAdminOrders() {
  const { capabilities, notify } = useStore();
  const [orders, setRemote] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async () => {
    if (!capabilities.includes("orders")) { setLoading(false); return; }
    setLoading(true);
    try {
      setRemote(await api.get<Order[]>("admin/orders"));
    } catch (error) {
      notify(error instanceof Error ? error.message : "Orders could not be loaded", "error");
    } finally {
      setLoading(false);
    }
  }, [capabilities, notify]);
  useEffect(() => { void reload(); }, [reload]);
  return { orders, setRemote, loading, reload };
}

"use client";

import type { RealtimePostgresChangesPayload } from "@supabase/supabase-js";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Order } from "@/lib/types";

/**
 * Daftar pesanan yang selalu mutakhir: realtime Supabase + polling cadangan
 * (jaringan kampus kadang memutus websocket).
 */
export function useLiveOrders({
  column,
  value,
  since,
  onChange,
}: {
  column: "user_id" | "tenant_id";
  value: string | null | undefined;
  since?: string;
  onChange?: (payload: RealtimePostgresChangesPayload<Order>) => void;
}) {
  const supabase = useMemo(() => createClient(), []);
  const [orders, setOrders] = useState<Order[] | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const load = useCallback(async () => {
    if (!value) return;
    let q = supabase
      .from("orders")
      .select("*, order_items(*), tenants(name, location, booth, brand_color, logo_text, photo_url)")
      .eq(column, value)
      .order("created_at", { ascending: false })
      .limit(100);
    if (since) q = q.gte("created_at", since);
    const { data } = await q;
    setOrders((data as Order[]) ?? []);
  }, [supabase, column, value, since]);

  useEffect(() => {
    load();
    if (!value) return;
    const channel = supabase
      .channel(`orders-${column}-${value}`)
      .on<Order>(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders", filter: `${column}=eq.${value}` },
        (payload) => {
          onChangeRef.current?.(payload);
          load();
        },
      )
      .subscribe();
    const poll = setInterval(load, 10_000);
    return () => {
      clearInterval(poll);
      supabase.removeChannel(channel);
    };
  }, [supabase, column, value, load]);

  return { orders, reload: load };
}

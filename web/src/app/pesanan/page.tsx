"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import TenantLogo from "@/components/TenantLogo";
import { useLiveOrders } from "@/components/useLiveOrders";
import { jam, queueLabel, rupiah, tanggalJam } from "@/lib/format";
import type { Order, OrderStatus } from "@/lib/types";

const STEPS: { status: OrderStatus; label: string }[] = [
  { status: "baru", label: "Dibayar" },
  { status: "diproses", label: "Diproses" },
  { status: "siap", label: "Siap diambil" },
  { status: "selesai", label: "Selesai" },
];

export default function PesananPage() {
  const { user, loading } = useAuth();
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("unsupported");

  useEffect(() => {
    if ("Notification" in window) setPermission(Notification.permission);
  }, []);

  const { orders } = useLiveOrders({
    column: "user_id",
    value: user?.id,
    onChange: (payload) => {
      const next = payload.new as Order;
      if (payload.eventType === "UPDATE" && next.status === "siap") {
        navigator.vibrate?.([200, 100, 200]);
        if ("Notification" in window && Notification.permission === "granted") {
          new Notification("Pesanan siap diambil! 🎉", {
            body: `Antrean ${queueLabel(next.queue_no)} · kode ambil ${next.pickup_code}`,
          });
        }
      }
    },
  });

  if (!loading && !user) {
    return (
      <div className="py-16 text-center">
        <p className="text-stone-600">Masuk untuk melihat pesananmu.</p>
        <Link href="/masuk?next=/pesanan" className="mt-4 inline-block font-semibold text-orange-600">
          Masuk →
        </Link>
      </div>
    );
  }

  const active = orders?.filter((o) => o.status !== "selesai") ?? [];
  const history = orders?.filter((o) => o.status === "selesai") ?? [];

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Pesanan saya</h1>
        {permission === "default" && (
          <button
            onClick={async () => setPermission(await Notification.requestPermission())}
            className="rounded-full bg-orange-50 px-3 py-1.5 text-sm font-medium text-orange-700"
          >
            🔔 Aktifkan notifikasi
          </button>
        )}
      </div>

      {orders === null && <p className="text-stone-400">Memuat…</p>}

      {orders && active.length === 0 && (
        <div className="rounded-2xl bg-white p-8 text-center ring-1 ring-stone-200">
          <p className="text-stone-500">Tidak ada pesanan aktif.</p>
          <Link href="/" className="mt-3 inline-block font-semibold text-orange-600">
            Pesan sekarang →
          </Link>
        </div>
      )}

      {active.map((o) => (
        <ActiveOrder key={o.id} order={o} />
      ))}

      {history.length > 0 && (
        <section>
          <h2 className="mb-2 font-semibold text-stone-600">Riwayat</h2>
          <div className="divide-y divide-stone-100 rounded-2xl bg-white ring-1 ring-stone-200">
            {history.map((o) => (
              <div key={o.id} className="flex items-center justify-between gap-3 p-4 text-sm">
                <div className="flex min-w-0 items-center gap-3">
                  {o.tenants && <TenantLogo tenant={o.tenants} size={36} />}
                  <div className="min-w-0">
                    <p className="font-medium">{o.tenants?.name}</p>
                    <p className="text-stone-500">
                      {o.order_items?.map((i) => `${i.qty}× ${i.name}`).join(", ")}
                    </p>
                  </div>
                </div>
                <div className="shrink-0 text-right text-stone-500">
                  <p>{rupiah(o.subtotal)}</p>
                  <p className="text-xs">{tanggalJam(o.created_at)}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function ActiveOrder({ order: o }: { order: Order }) {
  const stepIndex = STEPS.findIndex((s) => s.status === o.status);
  const ready = o.status === "siap";

  return (
    <section
      className={`overflow-hidden rounded-2xl bg-white ring-2 ${ready ? "ring-green-500" : "ring-stone-200"}`}
    >
      <div className="flex items-start justify-between gap-3 p-4">
        <div className="flex min-w-0 gap-3">
          {o.tenants && <TenantLogo tenant={o.tenants} size={48} />}
          <div className="min-w-0">
            <p className="text-lg font-bold leading-tight">{o.tenants?.name}</p>
            <p className="text-sm text-stone-500">
              📍 {o.tenants?.location}
              {o.tenants?.booth ? ` · ${o.tenants.booth}` : ""}
            </p>
            <p className="text-sm text-stone-500">
              Ambil: {o.pickup_at ? `jam ${jam(o.pickup_at)} WIB` : "secepatnya"}
            </p>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-xs text-stone-400">Antrean</p>
          <p className="text-2xl font-bold">{queueLabel(o.queue_no)}</p>
        </div>
      </div>

      <ol className="flex gap-1 px-4">
        {STEPS.map((s, i) => (
          <li key={s.status} className="flex-1">
            <div className={`h-1.5 rounded-full ${i <= stepIndex ? (ready ? "bg-green-500" : "bg-orange-500") : "bg-stone-200"}`} />
            <p className={`mt-1 text-xs ${i === stepIndex ? "font-semibold text-stone-800" : "text-stone-400"}`}>
              {s.label}
            </p>
          </li>
        ))}
      </ol>

      <div className={`m-4 rounded-xl p-4 text-center ${ready ? "bg-green-50" : "bg-stone-50"}`}>
        <p className={`text-sm ${ready ? "font-semibold text-green-700" : "text-stone-500"}`}>
          {ready ? "Siap diambil! Tunjukkan kode ini ke tenant" : "Kode ambil (tunjukkan saat mengambil)"}
        </p>
        <p className="mt-1 font-mono text-4xl font-bold tracking-[0.3em]">{o.pickup_code}</p>
      </div>

      <ul className="border-t border-stone-100 px-4 py-3 text-sm text-stone-600">
        {o.order_items?.map((i) => (
          <li key={i.id}>
            {i.qty}× {i.name}
            {i.note && <span className="text-stone-400"> — {i.note}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}

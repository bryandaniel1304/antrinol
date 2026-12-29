"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import TenantLogo from "@/components/TenantLogo";
import { minutesBetween, rupiah, startOfDayWIB } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { Checkout, Order, Tenant } from "@/lib/types";

const RANGES = [
  { label: "Hari ini", days: 0 },
  { label: "7 hari", days: 6 },
  { label: "30 hari", days: 29 },
];

export default function AdminPage() {
  const { profile, loading } = useAuth();
  const supabase = useMemo(() => createClient(), []);
  const [range, setRange] = useState(0);
  const [data, setData] = useState<{ checkouts: Checkout[]; orders: Order[]; tenants: Tenant[] } | null>(null);
  const isAdmin = profile?.role === "admin";

  useEffect(() => {
    if (!isAdmin) return;
    const since = startOfDayWIB(RANGES[range].days);
    Promise.all([
      supabase.from("checkouts").select("*").gte("created_at", since),
      supabase.from("orders").select("*, order_items(*)").gte("created_at", since),
      supabase.from("tenants").select("*").order("sort"),
    ]).then(([c, o, t]) =>
      setData({
        checkouts: (c.data as Checkout[]) ?? [],
        orders: (o.data as Order[]) ?? [],
        tenants: (t.data as Tenant[]) ?? [],
      }),
    );
  }, [supabase, isAdmin, range]);

  if (loading) return <p className="py-20 text-center text-stone-400">Memuat…</p>;
  if (!isAdmin) {
    return (
      <div className="py-16 text-center">
        <p className="text-stone-600">Halaman ini khusus pengelola kantin.</p>
        <Link href="/masuk" className="mt-4 inline-block font-semibold text-orange-600">
          Masuk →
        </Link>
      </div>
    );
  }

  const paid = data?.checkouts.filter((c) => c.status === "paid") ?? [];
  const closed = data?.checkouts.filter((c) => c.status !== "pending") ?? [];
  const orders = data?.orders ?? [];
  const readyMins = orders.filter((o) => o.ready_at).map((o) => minutesBetween(o.created_at, o.ready_at!));
  const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null);

  const perTenant = (data?.tenants ?? [])
    .map((t) => {
      const os = orders.filter((o) => o.tenant_id === t.id);
      return {
        tenant: t,
        count: os.length,
        revenue: os.reduce((n, o) => n + o.subtotal, 0),
        avgReady: avg(os.filter((o) => o.ready_at).map((o) => minutesBetween(o.created_at, o.ready_at!))),
      };
    })
    .sort((a, b) => b.revenue - a.revenue);

  const topItems = Object.entries(
    orders
      .flatMap((o) => o.order_items ?? [])
      .reduce<Record<string, number>>((acc, i) => ({ ...acc, [i.name]: (acc[i.name] ?? 0) + i.qty }), {}),
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Dashboard pengelola kantin</h1>
          <p className="text-sm text-stone-500">Ringkasan transaksi pre-order seluruh tenant.</p>
        </div>
        <div className="flex gap-2">
          {RANGES.map((r, i) => (
            <button
              key={r.label}
              onClick={() => setRange(i)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium ${
                range === i ? "bg-stone-900 text-white" : "bg-white text-stone-600 ring-1 ring-stone-200"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="Transaksi lunas" value={String(paid.length)} />
        <Kpi label="Nilai penjualan tenant" value={rupiah(paid.reduce((n, c) => n + c.subtotal, 0))} />
        <Kpi label="Pendapatan biaya layanan" value={rupiah(paid.reduce((n, c) => n + c.service_fee, 0))} />
        <Kpi
          label="Rata-rata waktu siap"
          value={avg(readyMins) !== null ? `${avg(readyMins)} menit` : "–"}
        />
        <Kpi label="Pesanan ke tenant" value={String(orders.length)} />
        <Kpi label="Pesanan aktif sekarang" value={String(orders.filter((o) => o.status !== "selesai").length)} />
        <Kpi
          label="Pembayaran berhasil"
          value={closed.length ? `${Math.round((paid.length / closed.length) * 100)}%` : "–"}
          hint="dari checkout yang selesai/kedaluwarsa"
        />
        <Kpi
          label="Rata-rata per transaksi"
          value={paid.length ? rupiah(Math.round(paid.reduce((n, c) => n + c.total, 0) / paid.length)) : "–"}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <section className="overflow-x-auto rounded-2xl bg-white ring-1 ring-stone-200">
          <table className="w-full text-sm">
            <thead className="bg-stone-50 text-left text-stone-500">
              <tr>
                <th className="px-4 py-2 font-medium">Tenant</th>
                <th className="px-4 py-2 text-right font-medium">Pesanan</th>
                <th className="px-4 py-2 text-right font-medium">Omzet</th>
                <th className="px-4 py-2 text-right font-medium">Rata-rata siap</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {perTenant.map(({ tenant, count, revenue, avgReady }) => (
                <tr key={tenant.id}>
                  <td className="px-4 py-2">
                    <span className="flex items-center gap-2">
                      <TenantLogo tenant={tenant} size={24} />
                      {tenant.name}
                      {!tenant.is_open && <span className="text-xs text-red-500">tutup</span>}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-right">{count}</td>
                  <td className="px-4 py-2 text-right">{rupiah(revenue)}</td>
                  <td className="px-4 py-2 text-right">{avgReady !== null ? `${avgReady} mnt` : "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="rounded-2xl bg-white p-4 ring-1 ring-stone-200">
          <h2 className="font-semibold">Menu terlaris</h2>
          <ol className="mt-3 space-y-2 text-sm">
            {topItems.map(([name, qty], i) => (
              <li key={name} className="flex justify-between gap-2">
                <span>
                  {i + 1}. {name}
                </span>
                <span className="text-stone-500">{qty} porsi</span>
              </li>
            ))}
            {topItems.length === 0 && <p className="text-stone-400">Belum ada pesanan.</p>}
          </ol>
        </section>
      </div>
    </div>
  );
}

function Kpi({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl bg-white p-4 ring-1 ring-stone-200">
      <p className="text-xs text-stone-500">{label}</p>
      <p className="mt-1 text-xl font-bold">{value}</p>
      {hint && <p className="mt-0.5 text-[11px] text-stone-400">{hint}</p>}
    </div>
  );
}

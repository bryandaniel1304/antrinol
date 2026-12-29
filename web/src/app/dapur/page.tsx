"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import MenuManager from "@/components/MenuManager";
import TenantLogo from "@/components/TenantLogo";
import { useLiveOrders } from "@/components/useLiveOrders";
import { jam, minutesBetween, queueLabel, rupiah, startOfDayWIB } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { Order, OrderStatus, Tenant } from "@/lib/types";

const COLUMNS: { status: OrderStatus; title: string; tone: string }[] = [
  { status: "baru", title: "Baru masuk", tone: "bg-orange-500" },
  { status: "diproses", title: "Sedang dimasak", tone: "bg-sky-500" },
  { status: "siap", title: "Siap diambil", tone: "bg-green-500" },
];

function beep() {
  try {
    const ctx = new AudioContext();
    [0, 0.3].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = 880;
      gain.gain.value = 0.15;
      osc.start(ctx.currentTime + offset);
      osc.stop(ctx.currentTime + offset + 0.18);
    });
  } catch {}
}

/** Urutan masak: yang jam ambilnya paling dekat duluan. */
function dueTime(o: Order) {
  return new Date(o.pickup_at ?? o.created_at).getTime();
}

export default function DapurPage() {
  const { profile, loading } = useAuth();
  const supabase = useMemo(() => createClient(), []);
  const tenantId = profile?.role === "tenant" ? profile.tenant_id : null;
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [tab, setTab] = useState<"pesanan" | "menu">("pesanan");
  const [since] = useState(() => startOfDayWIB());

  const { orders, reload } = useLiveOrders({
    column: "tenant_id",
    value: tenantId,
    since,
    onChange: (payload) => {
      if (payload.eventType === "INSERT") beep();
    },
  });

  const loadTenant = useCallback(async () => {
    if (!tenantId) return;
    const { data } = await supabase.from("tenants").select("*").eq("id", tenantId).single();
    setTenant(data as Tenant);
  }, [supabase, tenantId]);

  useEffect(() => {
    loadTenant();
  }, [loadTenant]);

  async function toggleOpen() {
    if (!tenant) return;
    await supabase.from("tenants").update({ is_open: !tenant.is_open }).eq("id", tenant.id);
    loadTenant();
  }

  if (loading) return <p className="py-20 text-center text-stone-400">Memuat…</p>;
  if (!tenantId) {
    return (
      <div className="py-16 text-center">
        <p className="text-stone-600">Halaman ini khusus akun tenant.</p>
        <Link href="/masuk" className="mt-4 inline-block font-semibold text-orange-600">
          Masuk sebagai tenant →
        </Link>
      </div>
    );
  }

  const list = orders ?? [];
  const done = list.filter((o) => o.status === "selesai");
  const readyTimes = list.filter((o) => o.ready_at).map((o) => minutesBetween(o.created_at, o.ready_at!));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-white p-4 ring-1 ring-stone-200">
        {tenant ? <TenantLogo tenant={tenant} size={52} /> : <div className="h-[52px] w-[52px] rounded-full bg-stone-100" />}
        <div className="mr-auto">
          <h1 className="text-xl font-bold">{tenant?.name ?? "…"}</h1>
          <p className="text-sm text-stone-500">Dashboard dapur · {tenant?.location}</p>
        </div>
        <button
          onClick={toggleOpen}
          className={`rounded-full px-4 py-2 text-sm font-semibold ${
            tenant?.is_open ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
          }`}
        >
          {tenant?.is_open ? "● Buka — terima pesanan" : "● Tutup — klik untuk buka"}
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Stat label="Pesanan hari ini" value={String(list.length)} />
        <Stat label="Omzet hari ini" value={rupiah(list.reduce((n, o) => n + o.subtotal, 0))} />
        <Stat
          label="Rata-rata siap"
          value={readyTimes.length ? `${Math.round(readyTimes.reduce((a, b) => a + b, 0) / readyTimes.length)} mnt` : "–"}
        />
      </div>

      <div className="flex gap-2">
        {(["pesanan", "menu"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium ${
              tab === t ? "bg-stone-900 text-white" : "bg-white text-stone-600 ring-1 ring-stone-200"
            }`}
          >
            {t === "pesanan" ? "Pesanan" : "Kelola menu"}
          </button>
        ))}
      </div>

      {tab === "menu" ? (
        <MenuManager tenantId={tenantId} />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            {COLUMNS.map((col) => {
              const items = list.filter((o) => o.status === col.status).sort((a, b) => dueTime(a) - dueTime(b));
              return (
                <section key={col.status} className="rounded-2xl bg-stone-100 p-3">
                  <h2 className="mb-3 flex items-center gap-2 px-1 font-semibold">
                    <span className={`h-2.5 w-2.5 rounded-full ${col.tone}`} />
                    {col.title}
                    <span className="ml-auto rounded-full bg-white px-2 text-sm">{items.length}</span>
                  </h2>
                  <div className="space-y-3">
                    {items.map((o) => (
                      <KitchenCard key={o.id} order={o} onChanged={reload} />
                    ))}
                    {items.length === 0 && <p className="px-1 py-6 text-center text-sm text-stone-400">Kosong</p>}
                  </div>
                </section>
              );
            })}
          </div>

          {done.length > 0 && (
            <details className="rounded-2xl bg-white p-4 ring-1 ring-stone-200">
              <summary className="cursor-pointer font-semibold">Selesai hari ini ({done.length})</summary>
              <ul className="mt-3 divide-y divide-stone-100 text-sm">
                {done.map((o) => (
                  <li key={o.id} className="flex justify-between py-2">
                    <span>
                      {queueLabel(o.queue_no)} · {o.customer_name}
                    </span>
                    <span className="text-stone-500">
                      {rupiah(o.subtotal)} · diambil {o.completed_at ? jam(o.completed_at) : ""}
                    </span>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white p-3 ring-1 ring-stone-200">
      <p className="text-xs text-stone-500">{label}</p>
      <p className="mt-1 text-lg font-bold sm:text-xl">{value}</p>
    </div>
  );
}

function KitchenCard({ order: o, onChanged }: { order: Order; onChanged: () => void }) {
  const supabase = useMemo(() => createClient(), []);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dueSoon = o.pickup_at && new Date(o.pickup_at).getTime() - Date.now() < 15 * 60 * 1000;

  async function run(fn: () => PromiseLike<{ error: { message: string } | null }>) {
    setBusy(true);
    setError(null);
    const { error } = await fn();
    if (error) setError(error.message);
    setBusy(false);
    onChanged();
  }

  return (
    <article className="rounded-xl bg-white p-3 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-lg font-bold">{queueLabel(o.queue_no)}</p>
          <p className="text-sm text-stone-600">{o.customer_name}</p>
        </div>
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
            !o.pickup_at ? "bg-orange-100 text-orange-700" : dueSoon ? "bg-red-100 text-red-700" : "bg-stone-100 text-stone-600"
          }`}
        >
          {o.pickup_at ? `Ambil ${jam(o.pickup_at)}` : "Secepatnya"}
        </span>
      </div>

      <ul className="mt-2 space-y-0.5 text-sm">
        {o.order_items?.map((i) => (
          <li key={i.id}>
            <span className="font-semibold">{i.qty}×</span> {i.name}
            {i.note && <p className="text-xs text-amber-700">↳ {i.note}</p>}
          </li>
        ))}
      </ul>
      <p className="mt-1 text-xs text-stone-400">Dibayar {jam(o.created_at)} · {rupiah(o.subtotal)}</p>

      {error && <p className="mt-2 rounded bg-red-50 px-2 py-1 text-xs text-red-700">{error}</p>}

      {o.status === "baru" && (
        <button
          disabled={busy}
          onClick={() => run(() => supabase.rpc("update_order_status", { p_order_id: o.id, p_status: "diproses" }))}
          className="mt-3 w-full rounded-lg bg-sky-500 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          Mulai masak
        </button>
      )}
      {o.status === "diproses" && (
        <button
          disabled={busy}
          onClick={() => run(() => supabase.rpc("update_order_status", { p_order_id: o.id, p_status: "siap" }))}
          className="mt-3 w-full rounded-lg bg-green-600 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          Tandai siap diambil
        </button>
      )}
      {o.status === "siap" && (
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => supabase.rpc("complete_order", { p_order_id: o.id, p_code: code }));
          }}
        >
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 4))}
            inputMode="numeric"
            placeholder="Kode ambil"
            className="w-full min-w-0 rounded-lg bg-stone-50 px-3 py-2 text-center font-mono tracking-widest ring-1 ring-stone-200"
          />
          <button
            disabled={busy || code.length !== 4}
            className="shrink-0 rounded-lg bg-stone-900 px-3 py-2 text-sm font-semibold text-white disabled:opacity-40"
          >
            Serahkan
          </button>
        </form>
      )}
    </article>
  );
}

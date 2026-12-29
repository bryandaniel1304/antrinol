"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { QtyStepper } from "@/components/AddToCartButton";
import { useAuth } from "@/components/AuthProvider";
import { useCart } from "@/components/CartProvider";
import TenantLogo from "@/components/TenantLogo";
import { jam, pickupSlots, rupiah } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { TenantBrand } from "@/lib/types";

export default function KeranjangPage() {
  const router = useRouter();
  const { user, profile } = useAuth();
  const { items, subtotal, setQty, setNote } = useCart();
  const [serviceFee, setServiceFee] = useState(0);
  const [pickupAt, setPickupAt] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const slots = useMemo(() => pickupSlots(15), []);

  const [brands, setBrands] = useState<Record<string, TenantBrand>>({});

  useEffect(() => {
    createClient()
      .from("app_settings")
      .select("service_fee")
      .single()
      .then(({ data }) => setServiceFee(data?.service_fee ?? 0));
  }, []);

  const tenantIds = [...new Set(items.map((i) => i.tenantId))].sort().join(",");
  useEffect(() => {
    if (!tenantIds) return;
    createClient()
      .from("tenants")
      .select("id, name, brand_color, logo_text")
      .in("id", tenantIds.split(","))
      .then(({ data }) =>
        setBrands(Object.fromEntries((data ?? []).map((t) => [t.id, t as TenantBrand]))),
      );
  }, [tenantIds]);

  const byTenant = useMemo(() => {
    const groups = new Map<string, { name: string; items: typeof items }>();
    for (const it of items) {
      const g = groups.get(it.tenantId) ?? { name: it.tenantName, items: [] };
      g.items.push(it);
      groups.set(it.tenantId, g);
    }
    return [...groups.entries()];
  }, [items]);

  async function checkout() {
    setError(null);
    if (!user) {
      router.push("/masuk?next=/keranjang");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({ menuItemId: i.menuItemId, qty: i.qty, note: i.note })),
          pickupAt: pickupAt || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Gagal membuat pembayaran");
      if (json.redirect.startsWith("http")) window.location.href = json.redirect;
      else router.push(json.redirect);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setSubmitting(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <div className="text-5xl">🛒</div>
        <h1 className="mt-4 text-xl font-bold">Keranjang masih kosong</h1>
        <p className="mt-1 text-stone-500">Pilih menu dari tenant kantin dulu.</p>
        <Link href="/" className="mt-6 inline-block rounded-xl bg-orange-500 px-5 py-3 font-semibold text-white">
          Lihat tenant
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="text-2xl font-bold">Keranjang</h1>

      {byTenant.map(([tenantId, group]) => (
        <section key={tenantId} className="rounded-2xl bg-white ring-1 ring-stone-200">
          <Link
            href={`/tenant/${tenantId}`}
            className="flex items-center gap-3 border-b border-stone-100 px-4 py-3 font-semibold"
          >
            {brands[tenantId] && <TenantLogo tenant={brands[tenantId]} size={32} />}
            {group.name}
          </Link>
          <div className="divide-y divide-stone-100">
            {group.items.map((it) => (
              <div key={it.menuItemId} className="space-y-2 p-4">
                <div className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{it.name}</p>
                    <p className="text-sm text-stone-500">{rupiah(it.price)}</p>
                  </div>
                  <QtyStepper qty={it.qty} onChange={(q) => setQty(it.menuItemId, q)} />
                </div>
                <input
                  value={it.note}
                  maxLength={140}
                  onChange={(e) => setNote(it.menuItemId, e.target.value)}
                  placeholder="Catatan (opsional), mis. tidak pedas"
                  className="w-full rounded-lg bg-stone-50 px-3 py-2 text-sm outline-none ring-1 ring-stone-200 focus:ring-orange-400"
                />
              </div>
            ))}
          </div>
        </section>
      ))}

      <section className="rounded-2xl bg-white p-4 ring-1 ring-stone-200">
        <label className="font-semibold" htmlFor="pickup">
          Kapan mau diambil?
        </label>
        <select
          id="pickup"
          value={pickupAt}
          onChange={(e) => setPickupAt(e.target.value)}
          className="mt-2 w-full rounded-xl bg-stone-50 px-3 py-2.5 ring-1 ring-stone-200"
        >
          <option value="">Secepatnya (setelah dibayar)</option>
          {slots.map((s) => (
            <option key={s} value={s}>
              Ambil jam {jam(s)} WIB
            </option>
          ))}
        </select>
        <p className="mt-2 text-xs text-stone-500">
          Tenant mulai memasak sesuai jam ambil, jadi makanan tetap hangat saat kamu datang.
        </p>
      </section>

      <section className="space-y-2 rounded-2xl bg-white p-4 ring-1 ring-stone-200">
        <Row label="Subtotal" value={rupiah(subtotal)} />
        <Row label="Biaya layanan" value={rupiah(serviceFee)} />
        <div className="border-t border-stone-100 pt-2">
          <Row label="Total bayar" value={rupiah(subtotal + serviceFee)} bold />
        </div>
      </section>

      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {profile?.role === "tenant" ? (
        <p className="text-center text-sm text-stone-500">Akun tenant tidak bisa memesan. Masuk sebagai mahasiswa.</p>
      ) : (
        <button
          onClick={checkout}
          disabled={submitting}
          className="w-full rounded-2xl bg-orange-500 py-4 text-lg font-bold text-white shadow-lg shadow-orange-200 hover:bg-orange-600 disabled:opacity-60"
        >
          {submitting ? "Menyiapkan pembayaran…" : `Bayar ${rupiah(subtotal + serviceFee)}`}
        </button>
      )}
      <p className="text-center text-xs text-stone-500">
        Pesanan baru dikirim ke tenant setelah pembayaran berhasil.
      </p>
    </div>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className={`flex justify-between ${bold ? "text-lg font-bold" : "text-stone-600"}`}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}

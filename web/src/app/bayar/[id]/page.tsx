"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useCart } from "@/components/CartProvider";
import { jam, rupiah } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { Checkout } from "@/lib/types";

export default function BayarPage() {
  const { id } = useParams<{ id: string }>();
  const supabase = useMemo(() => createClient(), []);
  const { clear } = useCart();
  const [checkout, setCheckout] = useState<Checkout | null>(null);
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const load = useCallback(async () => {
    const { data } = await supabase.from("checkouts").select("*").eq("id", id).maybeSingle();
    if (data) setCheckout(data as Checkout);
    else setMissing(true);
  }, [supabase, id]);

  const sync = useCallback(async () => {
    await fetch("/api/payments/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ checkoutId: id }),
    }).catch(() => {});
    await load();
  }, [id, load]);

  useEffect(() => {
    sync();
  }, [sync]);

  const status = checkout?.status;
  const provider = checkout?.provider;
  useEffect(() => {
    if (status !== "pending") return;
    const t = setInterval(provider === "midtrans" ? sync : load, provider === "midtrans" ? 5000 : 3000);
    return () => clearInterval(t);
  }, [status, provider, sync, load]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (status === "paid") clear();
  }, [status, clear]);

  async function simulate(action: "pay" | "cancel") {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/payments/simulator", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ checkoutId: id, action }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) setError(json.error ?? "Gagal memproses pembayaran");
    await load();
    setBusy(false);
  }

  if (missing) {
    return (
      <Centered icon="🔎" title="Pembayaran tidak ditemukan">
        <p className="text-stone-500">Pastikan kamu masuk dengan akun yang sama saat memesan.</p>
        <Link href="/masuk" className="mt-4 inline-block font-semibold text-orange-600">
          Masuk →
        </Link>
      </Centered>
    );
  }
  if (!checkout) return <p className="py-20 text-center text-stone-400">Memuat pembayaran…</p>;

  const secondsLeft = Math.max(0, Math.floor((new Date(checkout.expires_at).getTime() - now) / 1000));
  const tenants = [...new Set(checkout.items.map((i) => i.tenant_name))];

  if (checkout.status === "paid") {
    return (
      <Centered icon="✅" title="Pembayaran berhasil!">
        <p className="text-stone-600">
          Pesananmu sudah diteruskan ke {tenants.join(", ")}. Kami kabari begitu siap diambil.
        </p>
        <Link
          href="/pesanan"
          className="mt-6 inline-block rounded-xl bg-orange-500 px-6 py-3 font-semibold text-white"
        >
          Lihat status & kode ambil
        </Link>
      </Centered>
    );
  }

  if (checkout.status !== "pending" || secondsLeft === 0) {
    return (
      <Centered icon="⌛" title={checkout.status === "failed" ? "Pembayaran dibatalkan" : "Waktu pembayaran habis"}>
        <p className="text-stone-600">Pesanan tidak dibuat dan tidak ada dana yang terpotong.</p>
        <Link href="/keranjang" className="mt-6 inline-block rounded-xl bg-stone-900 px-6 py-3 font-semibold text-white">
          Kembali ke keranjang
        </Link>
      </Centered>
    );
  }

  return (
    <div className="mx-auto max-w-md space-y-4">
      <div className="rounded-2xl bg-white p-6 text-center ring-1 ring-stone-200">
        <p className="text-sm text-stone-500">Total pembayaran</p>
        <p className="text-3xl font-bold">{rupiah(checkout.total)}</p>
        <p className="mt-1 text-sm text-orange-600">
          Selesaikan dalam {String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:
          {String(secondsLeft % 60).padStart(2, "0")}
        </p>

        {checkout.provider === "simulator" ? (
          <>
            <div className="mx-auto mt-5 w-fit rounded-2xl bg-white p-3 ring-1 ring-stone-200">
              <QRCodeSVG value={`DEMO-QRIS|${checkout.id}|${checkout.total}`} size={200} />
            </div>
            <p className="mt-3 text-xs text-stone-500">
              <span className="font-semibold text-amber-700">Mode demo:</span> tidak ada uang sungguhan.
              Versi produksi memakai QRIS asli dari Midtrans (GoPay, OVO, DANA, ShopeePay, m-banking).
            </p>
            {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <button
              disabled={busy}
              onClick={() => simulate("pay")}
              className="mt-5 w-full rounded-xl bg-green-600 py-3 font-semibold text-white hover:bg-green-700 disabled:opacity-60"
            >
              Simulasikan pembayaran berhasil
            </button>
            <button
              disabled={busy}
              onClick={() => simulate("cancel")}
              className="mt-2 w-full rounded-xl py-2 text-sm text-stone-500 hover:bg-stone-50"
            >
              Batalkan
            </button>
          </>
        ) : (
          <>
            <p className="mt-5 text-sm text-stone-600">
              Pilih metode bayar (QRIS, e-wallet, virtual account) di halaman Midtrans. Status di sini
              diperbarui otomatis.
            </p>
            {checkout.payment_url && (
              <a
                href={checkout.payment_url}
                className="mt-4 block w-full rounded-xl bg-orange-500 py-3 font-semibold text-white hover:bg-orange-600"
              >
                Lanjutkan pembayaran
              </a>
            )}
          </>
        )}
      </div>

      <div className="rounded-2xl bg-white p-4 text-sm ring-1 ring-stone-200">
        <p className="font-semibold">Ringkasan pesanan</p>
        <ul className="mt-2 space-y-1 text-stone-600">
          {checkout.items.map((i) => (
            <li key={i.menu_item_id} className="flex justify-between gap-2">
              <span>
                {i.qty}× {i.name} <span className="text-stone-400">· {i.tenant_name}</span>
              </span>
              <span>{rupiah(i.price * i.qty)}</span>
            </li>
          ))}
          <li className="flex justify-between text-stone-400">
            <span>Biaya layanan</span>
            <span>{rupiah(checkout.service_fee)}</span>
          </li>
        </ul>
        <p className="mt-3 text-stone-500">
          Ambil: {checkout.pickup_at ? `jam ${jam(checkout.pickup_at)} WIB` : "secepatnya"}
        </p>
      </div>
    </div>
  );
}

function Centered({ icon, title, children }: { icon: string; title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-md py-14 text-center">
      <div className="text-6xl">{icon}</div>
      <h1 className="mt-4 text-2xl font-bold">{title}</h1>
      <div className="mt-2">{children}</div>
    </div>
  );
}

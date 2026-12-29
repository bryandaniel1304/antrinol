import Image from "next/image";
import Link from "next/link";
import TenantGrid, { type TenantSummary } from "@/components/TenantGrid";
import { APP_TAGLINE, CAMPUS } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";
import type { MenuItem, Tenant } from "@/lib/types";

export const dynamic = "force-dynamic";

const STEPS = [
  { icon: "📱", title: "Pilih menu", text: "Dari semua tenant kantin, kapan saja sebelum jam istirahat." },
  { icon: "💳", title: "Bayar online", text: "Lewat QRIS. Pesanan baru dikirim ke tenant setelah lunas." },
  { icon: "🔔", title: "Ambil saat siap", text: "Dapat notifikasi, tunjukkan kode ambil, langsung bawa." },
];

export default async function Home() {
  const supabase = await createClient();
  const [{ data: tenants }, { data: items }] = await Promise.all([
    supabase.from("tenants").select("*").order("sort"),
    supabase.from("menu_items").select("tenant_id, price, is_available"),
  ]);

  const menu = (items as Pick<MenuItem, "tenant_id" | "price" | "is_available">[]) ?? [];
  const summaries: TenantSummary[] = ((tenants as Tenant[]) ?? []).map((t) => {
    const own = menu.filter((m) => m.tenant_id === t.id && m.is_available);
    return {
      ...t,
      itemCount: own.length,
      minPrice: own.length ? Math.min(...own.map((m) => m.price)) : null,
    };
  });

  return (
    <div className="space-y-10">
      <section className="relative isolate overflow-hidden rounded-3xl bg-stone-900">
        <Image
          src="/images/kantin.jpg"
          alt="Ilustrasi suasana kantin kampus"
          fill
          priority
          sizes="(min-width: 1024px) 1024px, 100vw"
          className="-z-10 object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-stone-950/90 via-stone-900/65 to-stone-900/10" />
        <div className="px-6 py-10 text-white sm:px-10 sm:py-16">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur">
            📍 Kantin {CAMPUS} · Lantai 7
          </span>
          <h1 className="mt-4 max-w-xl text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl">
            {APP_TAGLINE.split(",")[0]},
            <br />
            <span className="text-orange-400">{APP_TAGLINE.split(",")[1]?.trim()}.</span>
          </h1>
          <p className="mt-4 max-w-md text-stone-200">
            Pesan dan bayar dari HP sebelum kelas selesai. Saat kamu sampai di kantin, makanan sudah
            siap diambil.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href="#tenant"
              className="rounded-xl bg-orange-500 px-5 py-3 font-semibold shadow-lg shadow-orange-900/30 hover:bg-orange-600"
            >
              Lihat {summaries.length} tenant
            </a>
            <Link
              href="/pesanan"
              className="rounded-xl bg-white/15 px-5 py-3 font-semibold backdrop-blur hover:bg-white/25"
            >
              Pesanan saya
            </Link>
          </div>
          <dl className="mt-10 flex gap-8 text-sm">
            <div>
              <dt className="text-stone-300">Tenant</dt>
              <dd className="text-2xl font-bold">{summaries.length}</dd>
            </div>
            <div>
              <dt className="text-stone-300">Menu</dt>
              <dd className="text-2xl font-bold">{menu.filter((m) => m.is_available).length}</dd>
            </div>
            <div>
              <dt className="text-stone-300">Pembayaran</dt>
              <dd className="text-2xl font-bold">QRIS</dd>
            </div>
          </dl>
        </div>
        <span className="absolute bottom-2 right-3 text-[10px] text-white/50">Ilustrasi AI</span>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        {STEPS.map((s, i) => (
          <div key={s.title} className="flex gap-4 rounded-2xl bg-white p-4 ring-1 ring-stone-200">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-orange-50 text-2xl">
              {s.icon}
            </div>
            <div>
              <p className="font-semibold">
                <span className="text-orange-500">{i + 1}.</span> {s.title}
              </p>
              <p className="mt-0.5 text-sm text-stone-500">{s.text}</p>
            </div>
          </div>
        ))}
      </section>

      <TenantGrid tenants={summaries} />
    </div>
  );
}

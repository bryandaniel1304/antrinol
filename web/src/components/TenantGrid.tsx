"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { rupiah } from "@/lib/format";
import type { Tenant } from "@/lib/types";
import TenantLogo from "./TenantLogo";

export type TenantSummary = Tenant & { itemCount: number; minPrice: number | null };

const DRINKS = ["Kopi", "Teh", "Minuman Cokelat", "Buah & Jus", "Minuman & Snack"];
const SNACKS = ["Waffle", "Minuman & Snack"];

const GROUPS: { label: string; match: (t: TenantSummary) => boolean }[] = [
  { label: "Semua", match: () => true },
  { label: "Makanan", match: (t) => ![...DRINKS, ...SNACKS, "Lainnya"].includes(t.category) },
  { label: "Minuman", match: (t) => DRINKS.includes(t.category) },
  { label: "Snack & Dessert", match: (t) => SNACKS.includes(t.category) },
];

export default function TenantGrid({ tenants }: { tenants: TenantSummary[] }) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState(0);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tenants.filter(
      (t) =>
        GROUPS[group].match(t) &&
        (!q || t.name.toLowerCase().includes(q) || t.category.toLowerCase().includes(q)),
    );
  }, [tenants, query, group]);

  return (
    <section id="tenant" className="scroll-mt-20">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold">Tenant kantin</h2>
          <p className="text-sm text-stone-500">Pilih tenant, pesan, lalu ambil di Lantai 7.</p>
        </div>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari tenant atau jenis makanan…"
          className="w-full rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-orange-400 sm:w-72"
        />
      </div>

      <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
        {GROUPS.map((g, i) => (
          <button
            key={g.label}
            onClick={() => setGroup(i)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition ${
              group === i ? "bg-stone-900 text-white" : "bg-white text-stone-600 ring-1 ring-stone-200"
            }`}
          >
            {g.label}
          </button>
        ))}
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((t) => (
          <Link
            key={t.id}
            href={`/tenant/${t.id}`}
            className="group overflow-hidden rounded-2xl bg-white ring-1 ring-stone-200 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-stone-200 hover:ring-orange-300"
          >
            <div className="relative aspect-[16/10] overflow-hidden bg-stone-100">
              {t.photo_url && (
                <Image
                  src={t.photo_url}
                  alt={`Makanan dari ${t.name}`}
                  fill
                  sizes="(min-width: 1024px) 320px, (min-width: 640px) 50vw, 100vw"
                  className={`object-cover transition duration-500 group-hover:scale-105 ${t.is_open ? "" : "grayscale"}`}
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
              {!t.is_open && (
                <span className="absolute left-3 top-3 rounded-full bg-black/75 px-2.5 py-1 text-xs font-semibold text-white">
                  Tutup
                </span>
              )}
              <span className="absolute bottom-3 right-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-stone-800 shadow">
                {t.minPrice !== null ? `mulai ${rupiah(t.minPrice)}` : "menu menyusul"}
              </span>
            </div>
            <div className="relative px-4 pb-4 pt-9">
              <TenantLogo tenant={t} size={56} className="absolute -top-7 left-4 ring-4 ring-white" />
              <p className="truncate text-lg font-semibold group-hover:text-orange-600">{t.name}</p>
              <p className="text-sm text-stone-500">
                {t.category}
                {t.itemCount > 0 && ` · ${t.itemCount} menu`}
              </p>
              <p className="mt-2 flex gap-3 text-xs text-stone-400">
                <span>📍 {t.location}</span>
                <span>⏱️ ± {t.prep_minutes} mnt</span>
              </p>
            </div>
          </Link>
        ))}
        {shown.length === 0 && (
          <p className="col-span-full py-10 text-center text-stone-400">Tidak ada tenant yang cocok.</p>
        )}
      </div>
    </section>
  );
}

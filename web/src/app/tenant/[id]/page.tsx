import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import AddToCartButton from "@/components/AddToCartButton";
import CartBar from "@/components/CartBar";
import TenantLogo from "@/components/TenantLogo";
import { rupiah } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { MenuItem, Tenant } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function TenantPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data: tenant }, { data: items }] = await Promise.all([
    supabase.from("tenants").select("*").eq("id", id).maybeSingle(),
    supabase.from("menu_items").select("*").eq("tenant_id", id).order("sort"),
  ]);
  if (!tenant) notFound();

  const t = tenant as Tenant;
  const menu = (items as MenuItem[]) ?? [];
  const categories = [...new Set(menu.map((m) => m.category ?? "Menu"))];

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-3xl bg-white ring-1 ring-stone-200">
        <div className="relative h-56 bg-stone-800 sm:h-72">
          {t.photo_url && (
            <Image
              src={t.photo_url}
              alt={`Makanan dari ${t.name}`}
              fill
              priority
              sizes="(min-width: 1024px) 1024px, 100vw"
              className={`object-cover ${t.is_open ? "" : "grayscale"}`}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/10" />
          <Link
            href="/"
            className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1.5 text-sm font-medium text-stone-800 shadow hover:bg-white"
          >
            ← Semua tenant
          </Link>
          <span className="absolute right-4 top-4 text-[10px] text-white/60">Ilustrasi AI</span>
          <div className="absolute inset-x-0 bottom-0 flex items-end gap-4 p-5 text-white">
            <TenantLogo tenant={t} size={76} className="ring-4 ring-white/90" />
            <div className="min-w-0 pb-1">
              <h1 className="truncate text-2xl font-bold sm:text-3xl">{t.name}</h1>
              <p className="text-white/80">{t.category}</p>
            </div>
          </div>
        </div>
        <div className="space-y-2 p-4">
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-full bg-stone-100 px-2.5 py-1 text-stone-600">
              📍 {t.location}
              {t.booth ? ` · ${t.booth}` : ""}
            </span>
            <span className="rounded-full bg-stone-100 px-2.5 py-1 text-stone-600">
              ⏱️ Siap ± {t.prep_minutes} menit
            </span>
            <span
              className={`rounded-full px-2.5 py-1 font-medium ${
                t.is_open ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"
              }`}
            >
              {t.is_open ? "● Buka" : "● Tutup"}
            </span>
          </div>
          {t.description && <p className="text-sm text-stone-600">{t.description}</p>}
        </div>
      </section>

      {!t.menu_verified && menu.length > 0 && (
        <p className="rounded-xl bg-amber-50 px-4 py-2 text-sm text-amber-800">
          Menu dan harga di bawah masih contoh dan belum diverifikasi tenant.
        </p>
      )}

      {menu.length === 0 && (
        <p className="rounded-2xl bg-white p-8 text-center text-stone-500 ring-1 ring-stone-200">
          Tenant ini belum mengunggah menu.
        </p>
      )}

      {categories.map((cat) => (
        <section key={cat}>
          <h2 className="mb-2 text-lg font-semibold text-stone-800">{cat}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {menu
              .filter((m) => (m.category ?? "Menu") === cat)
              .map((m) => (
                <div key={m.id} className="flex items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-stone-200">
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-stone-100">
                    {t.photo_url && (
                      <Image
                        src={t.photo_url}
                        alt=""
                        fill
                        sizes="80px"
                        className={`object-cover ${m.is_available && t.is_open ? "" : "grayscale opacity-60"}`}
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className={`font-medium leading-snug ${m.is_available ? "" : "text-stone-400"}`}>{m.name}</p>
                    {m.description && <p className="text-xs text-stone-500">{m.description}</p>}
                    <p className="mt-1 font-semibold text-orange-600">{rupiah(m.price)}</p>
                  </div>
                  <AddToCartButton
                    item={{ menuItemId: m.id, tenantId: t.id, tenantName: t.name, name: m.name, price: m.price }}
                    disabledReason={!t.is_open ? "Tutup" : !m.is_available ? "Habis" : null}
                  />
                </div>
              ))}
          </div>
        </section>
      ))}

      <CartBar />
    </div>
  );
}

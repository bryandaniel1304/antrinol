"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { rupiah } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { MenuItem } from "@/lib/types";

export default function MenuManager({ tenantId }: { tenantId: string }) {
  const supabase = useMemo(() => createClient(), []);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data } = await supabase.from("menu_items").select("*").eq("tenant_id", tenantId).order("sort");
    setItems((data as MenuItem[]) ?? []);
  }, [supabase, tenantId]);

  useEffect(() => {
    load();
  }, [load]);

  async function update(id: string, patch: Partial<MenuItem>) {
    setError(null);
    const { error } = await supabase.from("menu_items").update(patch).eq("id", id);
    if (error) setError(error.message);
    load();
  }

  async function remove(item: MenuItem) {
    if (!confirm(`Hapus "${item.name}" dari menu?`)) return;
    const { error } = await supabase.from("menu_items").delete().eq("id", item.id);
    if (error) setError(error.message);
    load();
  }

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const { error } = await supabase.from("menu_items").insert({
      tenant_id: tenantId,
      name: name.trim(),
      price: Number(price),
      category: category.trim() || null,
      sort: items.length + 1,
    });
    if (error) {
      setError(error.message);
      return;
    }
    setName("");
    setPrice("");
    load();
  }

  return (
    <div className="space-y-4">
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <div className="divide-y divide-stone-100 rounded-2xl bg-white ring-1 ring-stone-200">
        {items.map((m) => (
          <div key={m.id} className="flex flex-wrap items-center gap-3 p-3">
            <div className="min-w-40 flex-1">
              <p className={`font-medium ${m.is_available ? "" : "text-stone-400 line-through"}`}>{m.name}</p>
              <p className="text-xs text-stone-400">{m.category}</p>
            </div>
            <label className="flex items-center gap-1 text-sm text-stone-500">
              Rp
              <input
                type="number"
                min={0}
                step={500}
                defaultValue={m.price}
                onBlur={(e) => {
                  const v = Number(e.target.value);
                  if (v !== m.price) update(m.id, { price: v });
                }}
                className="w-24 rounded-lg bg-stone-50 px-2 py-1.5 text-right text-stone-800 ring-1 ring-stone-200"
              />
            </label>
            <button
              onClick={() => update(m.id, { is_available: !m.is_available })}
              className={`w-24 rounded-full px-3 py-1.5 text-xs font-semibold ${
                m.is_available ? "bg-green-100 text-green-700" : "bg-stone-200 text-stone-600"
              }`}
            >
              {m.is_available ? "Tersedia" : "Habis"}
            </button>
            <button onClick={() => remove(m)} aria-label={`Hapus ${m.name}`} className="text-stone-400 hover:text-red-600">
              ✕
            </button>
          </div>
        ))}
        {items.length === 0 && <p className="p-6 text-center text-sm text-stone-400">Belum ada menu.</p>}
      </div>

      <form onSubmit={add} className="grid gap-2 rounded-2xl bg-white p-4 ring-1 ring-stone-200 sm:grid-cols-[1fr_8rem_8rem_auto]">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nama menu baru"
          required
          maxLength={80}
          className="rounded-lg bg-stone-50 px-3 py-2 ring-1 ring-stone-200"
        />
        <input
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder="Harga"
          type="number"
          min={0}
          step={500}
          required
          className="rounded-lg bg-stone-50 px-3 py-2 ring-1 ring-stone-200"
        />
        <input
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          placeholder="Kategori"
          className="rounded-lg bg-stone-50 px-3 py-2 ring-1 ring-stone-200"
        />
        <button className="rounded-lg bg-orange-500 px-4 py-2 font-semibold text-white">
          Tambah{price ? ` · ${rupiah(Number(price))}` : ""}
        </button>
      </form>
    </div>
  );
}

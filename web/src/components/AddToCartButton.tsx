"use client";

import type { CartItem } from "@/lib/types";
import { useCart } from "./CartProvider";

export default function AddToCartButton({
  item,
  disabledReason,
}: {
  item: Omit<CartItem, "qty" | "note">;
  disabledReason: string | null;
}) {
  const { items, add, setQty } = useCart();
  const inCart = items.find((i) => i.menuItemId === item.menuItemId);

  if (disabledReason) {
    return (
      <span className="rounded-full bg-stone-100 px-3 py-1.5 text-sm text-stone-400">{disabledReason}</span>
    );
  }

  if (inCart) {
    return <QtyStepper qty={inCart.qty} onChange={(q) => setQty(item.menuItemId, q)} />;
  }

  return (
    <button
      onClick={() => add(item)}
      className="rounded-full bg-orange-500 px-4 py-1.5 text-sm font-semibold text-white hover:bg-orange-600"
    >
      Tambah
    </button>
  );
}

export function QtyStepper({ qty, onChange }: { qty: number; onChange: (qty: number) => void }) {
  return (
    <div className="flex items-center gap-1 rounded-full bg-orange-50 p-1">
      <button
        aria-label="Kurangi"
        onClick={() => onChange(qty - 1)}
        className="grid h-7 w-7 place-items-center rounded-full bg-white font-bold text-orange-600 shadow-sm"
      >
        −
      </button>
      <span className="w-6 text-center text-sm font-semibold">{qty}</span>
      <button
        aria-label="Tambah"
        onClick={() => onChange(qty + 1)}
        disabled={qty >= 20}
        className="grid h-7 w-7 place-items-center rounded-full bg-orange-500 font-bold text-white shadow-sm disabled:opacity-40"
      >
        +
      </button>
    </div>
  );
}

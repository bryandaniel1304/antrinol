"use client";

import Link from "next/link";
import { rupiah } from "@/lib/format";
import { useCart } from "./CartProvider";

/** Bar melayang di bawah layar HP selama keranjang berisi. */
export default function CartBar() {
  const { count, subtotal } = useCart();
  if (count === 0) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-20 p-4">
      <Link
        href="/keranjang"
        className="mx-auto flex max-w-md items-center justify-between rounded-2xl bg-stone-900 px-5 py-4 text-white shadow-xl"
      >
        <span className="font-medium">🛒 {count} item</span>
        <span className="font-semibold">{rupiah(subtotal)} · Lihat keranjang →</span>
      </Link>
    </div>
  );
}

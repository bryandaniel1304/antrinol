"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { APP_NAME } from "@/lib/config";
import { useAuth } from "./AuthProvider";
import { useCart } from "./CartProvider";

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const active = usePathname().startsWith(href);
  return (
    <Link
      href={href}
      className={`rounded-lg px-3 py-2 font-medium transition ${
        active ? "bg-orange-50 text-orange-700" : "text-stone-600 hover:bg-stone-100"
      }`}
    >
      {children}
    </Link>
  );
}

export default function Header() {
  const { user, profile, loading, signOut } = useAuth();
  const { count } = useCart();
  const isTenant = profile?.role === "tenant";

  return (
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-2 px-4">
        <Link href="/" className="flex items-center gap-2 font-bold text-stone-900">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-orange-500 text-sm text-white">
            0
          </span>
          <span className="hidden sm:inline">{APP_NAME}</span>
        </Link>

        <nav className="ml-auto flex items-center gap-1 text-sm">
          {isTenant && <NavLink href="/dapur">Dapur</NavLink>}
          {profile?.role === "admin" && <NavLink href="/admin">Admin</NavLink>}
          {user && !isTenant && <NavLink href="/pesanan">Pesanan</NavLink>}
          {!isTenant && (
            <Link
              href="/keranjang"
              aria-label="Keranjang"
              className="relative rounded-lg px-3 py-2 text-stone-600 hover:bg-stone-100"
            >
              🛒
              {count > 0 && (
                <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-orange-500 px-1 text-xs font-bold text-white">
                  {count}
                </span>
              )}
            </Link>
          )}
          {!loading &&
            (user ? (
              <button
                onClick={signOut}
                className="rounded-lg px-3 py-2 font-medium text-stone-600 hover:bg-stone-100"
              >
                Keluar
              </button>
            ) : (
              <Link
                href="/masuk"
                className="rounded-lg bg-stone-900 px-3 py-2 font-medium text-white hover:bg-stone-700"
              >
                Masuk
              </Link>
            ))}
        </nav>
      </div>
    </header>
  );
}

import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

/** Klien dengan sesi pengguna dari cookie (untuk server component & route handler). */
export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Dipanggil dari server component; middleware yang menyegarkan sesi.
        }
      },
    },
  });
}

/** Klien tanpa sesi, untuk webhook gateway pembayaran. */
export function createAnonClient() {
  return createSupabaseClient(url, key, { auth: { persistSession: false } });
}

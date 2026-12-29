import { NextResponse } from "next/server";
import { createSnapTransaction } from "@/lib/payments/midtrans";
import { closeCheckout, paymentProvider, setCheckoutPayment } from "@/lib/payments/provider";
import { createClient } from "@/lib/supabase/server";
import type { Checkout } from "@/lib/types";

/**
 * Membuat sesi pembayaran (checkout). Belum ada pesanan yang dikirim ke tenant di sini:
 * pesanan baru tercipta saat pembayaran dikonfirmasi gateway.
 */
export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu" }, { status: 401 });
  }

  let body: { items?: unknown; pickupAt?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid" }, { status: 400 });
  }

  const items = Array.isArray(body.items)
    ? body.items.map((i: { menuItemId?: unknown; qty?: unknown; note?: unknown }) => ({
        menu_item_id: String(i.menuItemId),
        qty: Number(i.qty),
        note: typeof i.note === "string" ? i.note : "",
      }))
    : [];
  const pickupAt = typeof body.pickupAt === "string" && body.pickupAt ? body.pickupAt : null;
  const provider = paymentProvider();

  const { data, error } = await supabase.rpc("create_checkout", {
    p_items: items,
    p_pickup_at: pickupAt,
    p_provider: provider,
  });
  if (error || !data) {
    return NextResponse.json({ error: error?.message ?? "Gagal membuat pembayaran" }, { status: 400 });
  }
  const checkout = data as Checkout;

  if (provider === "simulator") {
    return NextResponse.json({ redirect: `/bayar/${checkout.id}` });
  }

  const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", user.id).single();
  const origin = process.env.NEXT_PUBLIC_APP_URL ?? new URL(req.url).origin;
  try {
    const snap = await createSnapTransaction(
      checkout,
      { name: profile?.full_name ?? "Mahasiswa", email: user.email ?? undefined },
      `${origin}/bayar/${checkout.id}`,
    );
    await setCheckoutPayment(checkout.id, snap.token, snap.redirect_url);
    return NextResponse.json({ redirect: snap.redirect_url });
  } catch (e) {
    await closeCheckout(checkout.id, "failed").catch(() => {});
    const message = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: `Gagal menghubungi Midtrans: ${message}` }, { status: 502 });
  }
}

import { NextResponse } from "next/server";
import { syncMidtransStatus } from "@/lib/payments/midtrans";
import { closeCheckout } from "@/lib/payments/provider";
import { createClient } from "@/lib/supabase/server";
import type { Checkout } from "@/lib/types";

/**
 * Dipanggil halaman /bayar untuk menarik status terbaru dari gateway.
 * Berguna saat webhook belum sampai (mis. ketika server masih di localhost).
 */
export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Silakan masuk terlebih dahulu" }, { status: 401 });

  const { checkoutId } = (await req.json().catch(() => ({}))) as { checkoutId?: string };
  const load = async () =>
    (await supabase.from("checkouts").select("*").eq("id", checkoutId ?? "").maybeSingle()).data as Checkout | null;

  const checkout = await load();
  if (!checkout) return NextResponse.json({ error: "Pembayaran tidak ditemukan" }, { status: 404 });

  if (checkout.status === "pending") {
    try {
      if (checkout.provider === "midtrans") {
        await syncMidtransStatus(checkout.id);
      } else if (new Date(checkout.expires_at) < new Date()) {
        await closeCheckout(checkout.id, "expired");
      }
    } catch (e) {
      console.error("Sinkron pembayaran gagal", e);
    }
  }

  return NextResponse.json({ status: (await load())?.status ?? checkout.status });
}

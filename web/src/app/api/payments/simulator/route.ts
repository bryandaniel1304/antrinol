import { NextResponse } from "next/server";
import { closeCheckout, confirmPayment, paymentProvider } from "@/lib/payments/provider";
import { createClient } from "@/lib/supabase/server";
import type { Checkout } from "@/lib/types";

/** Gateway tiruan untuk demo proposal: tidak ada uang sungguhan yang berpindah. */
export async function POST(req: Request) {
  if (paymentProvider() !== "simulator") {
    return NextResponse.json({ error: "Simulator pembayaran tidak aktif" }, { status: 403 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Silakan masuk terlebih dahulu" }, { status: 401 });

  const { checkoutId, action } = (await req.json().catch(() => ({}))) as { checkoutId?: string; action?: string };
  const { data } = await supabase.from("checkouts").select("*").eq("id", checkoutId ?? "").maybeSingle();
  const checkout = data as Checkout | null;
  if (!checkout) return NextResponse.json({ error: "Pembayaran tidak ditemukan" }, { status: 404 });
  if (checkout.status !== "pending") return NextResponse.json({ status: checkout.status });

  if (action === "cancel") {
    await closeCheckout(checkout.id, "failed");
    return NextResponse.json({ status: "failed" });
  }
  if (new Date(checkout.expires_at) < new Date()) {
    await closeCheckout(checkout.id, "expired");
    return NextResponse.json({ status: "expired" });
  }

  try {
    await confirmPayment(checkout.id, checkout.total, `SIM-${Date.now()}`);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 400 });
  }
  return NextResponse.json({ status: "paid" });
}

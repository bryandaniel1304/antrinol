import "server-only";
import { createAnonClient } from "@/lib/supabase/server";

export type PaymentProvider = "midtrans" | "simulator";

export function paymentProvider(): PaymentProvider {
  const p = process.env.PAYMENT_PROVIDER;
  if (p === "midtrans" || p === "simulator") return p;
  return process.env.MIDTRANS_SERVER_KEY ? "midtrans" : "simulator";
}

function secret() {
  const s = process.env.PAYMENT_CONFIRM_SECRET;
  if (!s) throw new Error("PAYMENT_CONFIRM_SECRET belum diisi di .env.local");
  return s;
}

/**
 * Menandai checkout lunas dan membuat pesanan untuk tiap tenant.
 * Hanya boleh dipanggil setelah gateway mengonfirmasi pembayaran.
 */
export async function confirmPayment(checkoutId: string, grossAmount: number, providerRef: string | null) {
  const { error } = await createAnonClient().rpc("confirm_checkout_payment", {
    p_checkout_id: checkoutId,
    p_secret: secret(),
    p_gross_amount: grossAmount,
    p_provider_ref: providerRef,
  });
  if (error) throw new Error(error.message);
}

export async function closeCheckout(checkoutId: string, status: "expired" | "failed") {
  const { error } = await createAnonClient().rpc("close_checkout", {
    p_checkout_id: checkoutId,
    p_secret: secret(),
    p_status: status,
  });
  if (error) throw new Error(error.message);
}

export async function setCheckoutPayment(checkoutId: string, providerRef: string, paymentUrl: string) {
  const { error } = await createAnonClient().rpc("set_checkout_payment", {
    p_checkout_id: checkoutId,
    p_secret: secret(),
    p_provider_ref: providerRef,
    p_payment_url: paymentUrl,
  });
  if (error) throw new Error(error.message);
}

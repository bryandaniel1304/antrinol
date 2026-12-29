import "server-only";
import crypto from "node:crypto";
import type { Checkout } from "@/lib/types";
import { closeCheckout, confirmPayment } from "./provider";

// Dokumentasi: https://docs.midtrans.com/reference/snap-api-overview
const isProduction = process.env.MIDTRANS_IS_PRODUCTION === "true";
const SNAP_URL = isProduction
  ? "https://app.midtrans.com/snap/v1/transactions"
  : "https://app.sandbox.midtrans.com/snap/v1/transactions";
const API_BASE = isProduction ? "https://api.midtrans.com" : "https://api.sandbox.midtrans.com";

function serverKey() {
  const key = process.env.MIDTRANS_SERVER_KEY;
  if (!key) throw new Error("MIDTRANS_SERVER_KEY belum diisi di .env.local");
  return key;
}

function authHeader() {
  return "Basic " + Buffer.from(serverKey() + ":").toString("base64");
}

export async function createSnapTransaction(
  checkout: Checkout,
  customer: { name: string; email?: string },
  finishUrl: string,
): Promise<{ token: string; redirect_url: string }> {
  const itemDetails = checkout.items.map((it) => ({
    id: it.menu_item_id.slice(0, 50),
    price: it.price,
    quantity: it.qty,
    name: `${it.name} (${it.tenant_name})`.slice(0, 50),
  }));
  if (checkout.service_fee > 0) {
    itemDetails.push({ id: "biaya-layanan", price: checkout.service_fee, quantity: 1, name: "Biaya layanan" });
  }
  const minutesLeft = Math.max(1, Math.round((new Date(checkout.expires_at).getTime() - Date.now()) / 60000));

  const res = await fetch(SNAP_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", Authorization: authHeader() },
    body: JSON.stringify({
      transaction_details: { order_id: checkout.id, gross_amount: checkout.total },
      item_details: itemDetails,
      customer_details: { first_name: customer.name.slice(0, 255), email: customer.email },
      callbacks: { finish: finishUrl },
      expiry: { unit: "minutes", duration: minutesLeft },
    }),
  });
  const json = await res.json();
  if (!res.ok || !json.token) {
    throw new Error(Array.isArray(json.error_messages) ? json.error_messages.join(", ") : `HTTP ${res.status}`);
  }
  return json;
}

type MidtransStatus = {
  status_code: string;
  transaction_status?: string;
  fraud_status?: string;
  gross_amount?: string;
  transaction_id?: string;
  order_id?: string;
  signature_key?: string;
};

export function verifySignature(n: MidtransStatus) {
  if (!n.order_id || !n.status_code || !n.gross_amount || !n.signature_key) return false;
  const expected = crypto
    .createHash("sha512")
    .update(n.order_id + n.status_code + n.gross_amount + serverKey())
    .digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(n.signature_key);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

async function getStatus(orderId: string): Promise<MidtransStatus | null> {
  const res = await fetch(`${API_BASE}/v2/${encodeURIComponent(orderId)}/status`, {
    headers: { Accept: "application/json", Authorization: authHeader() },
    cache: "no-store",
  });
  const json = (await res.json()) as MidtransStatus;
  if (String(json.status_code) === "404") return null; // belum memilih metode bayar
  return json;
}

/** Ambil status resmi dari Midtrans lalu terapkan ke database. */
export async function syncMidtransStatus(checkoutId: string) {
  const st = await getStatus(checkoutId);
  if (!st?.transaction_status) return;
  const s = st.transaction_status;
  if (s === "settlement" || (s === "capture" && st.fraud_status === "accept")) {
    await confirmPayment(checkoutId, Math.round(Number(st.gross_amount)), st.transaction_id ?? null);
  } else if (s === "expire") {
    await closeCheckout(checkoutId, "expired");
  } else if (s === "cancel" || s === "deny" || s === "failure") {
    await closeCheckout(checkoutId, "failed");
  }
}

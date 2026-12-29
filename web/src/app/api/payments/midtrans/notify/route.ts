import { NextResponse } from "next/server";
import { syncMidtransStatus, verifySignature } from "@/lib/payments/midtrans";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Webhook "Payment Notification URL" Midtrans.
 * Isi di Midtrans Dashboard: https://<domain>/api/payments/midtrans/notify
 */
export async function POST(req: Request) {
  const notification = await req.json().catch(() => null);
  if (!notification || !verifySignature(notification)) {
    return NextResponse.json({ error: "Signature tidak valid" }, { status: 403 });
  }
  // Notifikasi uji dari dashboard Midtrans memakai order_id acak; cukup diakui.
  if (!UUID.test(notification.order_id)) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  try {
    // Jangan percaya isi notifikasi mentah: ambil ulang status resmi dari API Midtrans.
    await syncMidtransStatus(notification.order_id);
  } catch (e) {
    console.error("Webhook Midtrans gagal diproses", e);
    return NextResponse.json({ error: "Gagal memproses" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}

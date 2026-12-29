# AntriNol: Pre-order Kantin BINUS @Alam Sutera

Prototipe untuk proposal bisnis. Mahasiswa memesan dan membayar dari HP, tenant memasak sesuai jam
ambil, lalu mahasiswa mengambil pesanan dengan kode 4 digit tanpa antre.

Riset tenant dan sumbernya ada di [`../RISET-TENANT.md`](../RISET-TENANT.md).

## Alur

```
Mahasiswa                     Sistem                                  Tenant
─────────                     ──────                                  ──────
Pilih menu (bisa lintas tenant)
Pilih jam ambil
Bayar ───────────────► checkout (status: pending)
                       ✗ belum ada pesanan apa pun
                       Gateway konfirmasi lunas
                       ├─► checkout = paid
                       └─► 1 pesanan per tenant + no. antrean + kode ambil ──► muncul di dashboard (bunyi)
                                                                              Mulai masak → Siap diambil
Notifikasi "siap" ◄──────────────────────────────────────────────────────────┘
Tunjukkan kode ambil ─────────────────────────────────────────────────────────► cocokkan kode → Selesai
```

**Pesanan tidak pernah dibuat sebelum pembayaran lunas.** Satu-satunya jalan pesanan tercipta adalah
fungsi database `confirm_checkout_payment`, yang hanya bisa dipanggil server dengan
`PAYMENT_CONFIRM_SECRET` dan memeriksa nominal bayar sama dengan total checkout. Harga selalu dihitung
ulang dari database, bukan dari browser. Checkout yang tidak dibayar dalam 15 menit kedaluwarsa.

## Halaman

| URL | Untuk | Isi |
|---|---|---|
| `/` | Semua | Daftar 20 tenant, cari & filter |
| `/tenant/[id]` | Mahasiswa | Menu, tambah ke keranjang |
| `/keranjang` | Mahasiswa | Catatan per item, pilih jam ambil, bayar |
| `/bayar/[id]` | Mahasiswa | Halaman pembayaran (QRIS demo / Midtrans) |
| `/pesanan` | Mahasiswa | Status realtime, no. antrean, kode ambil, notifikasi |
| `/dapur` | Tenant | Papan pesanan (baru, dimasak, siap), buka/tutup toko, kelola menu & stok |
| `/admin` | Pengelola kantin | Transaksi, omzet per tenant, biaya layanan, waktu siap rata-rata, menu terlaris |

## Menjalankan

```bash
npm install
npm run dev
```

Buka http://localhost:3000. File `.env.local` sudah terisi untuk project Supabase `kantin-binus`
(lihat `.env.example` untuk daftar variabel).

### Akun demo

Semua akun demo memakai password `demo12345`. Di halaman Masuk ada tombol pengisi otomatis
(muncul jika `NEXT_PUBLIC_DEMO_MODE=true`).

| Peran | Email |
|---|---|
| Mahasiswa | `mahasiswa@kantin.test` |
| Admin kantin | `admin@kantin.test` |
| Tenant | `<id-tenant>@kantin.test`, mis. `umami-dimsum@kantin.test`, `jjs@kantin.test` |

Mahasiswa baru bisa mendaftar sendiri dari halaman Masuk, khusus email `@binus.ac.id` (dicek di
fungsi database `register_student`). Akun demo `@kantin.test` dibuat lewat `private.create_auth_user`
di seed, yang tidak bisa dipanggil dari aplikasi.

## Pembayaran

`PAYMENT_PROVIDER` di `.env.local`:

- **`simulator`** (default): halaman QRIS tiruan dengan tombol "Simulasikan pembayaran berhasil".
  Tidak ada uang sungguhan. Cocok untuk presentasi.
- **`midtrans`**: Midtrans Snap (QRIS, GoPay, ShopeePay, OVO via QRIS, virtual account, kartu).
  1. Daftar di https://dashboard.midtrans.com, masuk mode **Sandbox**.
  2. Settings → Access Keys → salin **Server Key** ke `MIDTRANS_SERVER_KEY`.
  3. Ubah `PAYMENT_PROVIDER=midtrans`, restart `npm run dev`.
  4. Setelah aplikasi online, isi Settings → Payment → Notification URL dengan
     `https://<domain>/api/payments/midtrans/notify`. Di localhost webhook tidak sampai, tapi halaman
     `/bayar` tetap menarik status dari API Midtrans setiap 5 detik.

## Gambar

- `public/images/kantin.jpg` dan `public/images/tenants/*.jpg` adalah **ilustrasi buatan AI**
  (Figma, model gemini-3.1-flash-lite-image, Okt 2026), bukan foto asli kantin atau tenant. Tiap
  tenant punya satu foto makanan andalan, dan semua item menunya memakai foto itu. Tenant yang jenis
  makanannya belum diketahui memakai `lainnya.jpg`. Hasil generate juga tersimpan di file Figma
  "AntriNol – Gambar Prototipe".
- Logo tenant adalah monogram SVG sementara (`src/components/TenantLogo.tsx`), dibuat dari kolom
  `brand_color` dan `logo_text` di tabel `tenants`.
- Ganti dengan foto dan logo resmi dari tenant: taruh file di `public/images/tenants/` lalu ubah
  kolom `photo_url`.

## Struktur

```
supabase/migrations/   skema, RLS, fungsi checkout & pembayaran
supabase/seed.sql      20 tenant, 82 menu contoh, akun demo
src/app/api/checkout   membuat checkout + transaksi gateway
src/app/api/payments/  simulator, sinkron status, webhook Midtrans
src/lib/payments/      integrasi Midtrans & konfirmasi pembayaran
```

Database: Supabase project `kantin-binus` (ref `zbcbqvoukzffvtrpekxc`, region Singapura).

## Sebelum dipakai sungguhan

- Verifikasi daftar tenant, menu, harga, dan nomor booth (lihat RISET-TENANT.md).
- Pendaftaran sudah dibatasi ke `@binus.ac.id`, tapi kepemilikan email belum diverifikasi: siapa pun
  bisa mendaftar memakai alamat orang lain. Ganti dengan login SSO BINUS, atau tambah email konfirmasi.
- Matikan `NEXT_PUBLIC_DEMO_MODE` dan hapus akun `@kantin.test`.
- Aktifkan "Leaked password protection" di Supabase Auth.
- Putuskan alur dana: pembayaran masuk ke satu merchant (pengelola) lalu dibagikan ke tenant, atau
  per-tenant. Biaya layanan sekarang Rp1.000 per transaksi (tabel `app_settings`).
- Deploy (mis. Vercel) dan pasang Notification URL Midtrans.

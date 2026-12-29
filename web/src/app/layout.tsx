import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AuthProvider } from "@/components/AuthProvider";
import { CartProvider } from "@/components/CartProvider";
import Header from "@/components/Header";
import { APP_NAME, APP_TAGLINE, CAMPUS } from "@/lib/config";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: `${APP_NAME} — Pre-order Kantin ${CAMPUS}`,
  description: `${APP_TAGLINE}. Pesan dan bayar makanan kantin ${CAMPUS} dari HP, ambil saat siap.`,
};

export const viewport: Viewport = {
  themeColor: "#f97316",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <AuthProvider>
          <CartProvider>
            <Header />
            <main className="mx-auto min-h-[calc(100vh-3.5rem)] max-w-5xl px-4 pb-16 pt-6">
              {children}
            </main>
            <footer className="border-t border-stone-200 bg-white">
              <div className="mx-auto flex max-w-5xl flex-col gap-1 px-4 py-6 text-xs text-stone-500 sm:flex-row sm:justify-between">
                <p>
                  <span className="font-semibold text-stone-700">{APP_NAME}</span> · Prototipe pre-order
                  kantin {CAMPUS}
                </p>
                <p className="max-w-md sm:text-right">
                  Foto makanan dan suasana kantin adalah ilustrasi buatan AI. Logo tenant masih
                  sementara. Menu dan harga contoh, perlu dikonfirmasi ke pengelola kantin.
                </p>
              </div>
            </footer>
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}

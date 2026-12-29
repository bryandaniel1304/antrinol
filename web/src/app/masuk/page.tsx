"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { APP_NAME, DEMO_MODE } from "@/lib/config";
import { createClient } from "@/lib/supabase/client";

// Akun hasil seed (supabase/seed.sql), hanya tampil saat NEXT_PUBLIC_DEMO_MODE=true.
const DEMO_ACCOUNTS = [
  { label: "Mahasiswa", email: "mahasiswa@kantin.test" },
  { label: "Tenant Umami Dimsum", email: "umami-dimsum@kantin.test" },
  { label: "Admin kantin", email: "admin@kantin.test" },
];
const DEMO_PASSWORD = "demo12345";

export default function MasukPage() {
  return (
    <Suspense>
      <MasukForm />
    </Suspense>
  );
}

function MasukForm() {
  const router = useRouter();
  const next = useSearchParams().get("next");
  const [mode, setMode] = useState<"masuk" | "daftar">("masuk");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [nim, setNim] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const supabase = createClient();
    try {
      if (mode === "daftar") {
        const { error } = await supabase.rpc("register_student", {
          p_email: email,
          p_password: password,
          p_full_name: fullName,
          p_nim: nim,
        });
        if (error) throw new Error(error.message);
      }
      const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw new Error(error.message === "Invalid login credentials" ? "Email atau password salah" : error.message);

      const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).single();
      const home = profile?.role === "tenant" ? "/dapur" : profile?.role === "admin" ? "/admin" : "/";
      router.replace(next && profile?.role === "student" ? next : home);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-sm py-6">
      <h1 className="text-2xl font-bold">{mode === "masuk" ? "Masuk" : "Daftar akun mahasiswa"}</h1>
      <p className="mt-1 text-sm text-stone-500">
        {mode === "masuk" ? `Masuk ke ${APP_NAME} untuk memesan.` : "Khusus mahasiswa dengan email @binus.ac.id."}
      </p>

      <form onSubmit={submit} className="mt-6 space-y-3">
        {mode === "daftar" && (
          <>
            <Field label="Nama lengkap" value={fullName} onChange={setFullName} required />
            <Field label="NIM" value={nim} onChange={setNim} inputMode="numeric" />
          </>
        )}
        <Field
          label={mode === "daftar" ? "Email BINUS" : "Email"}
          type="email"
          value={email}
          onChange={setEmail}
          required
          autoComplete="email"
          placeholder={mode === "daftar" ? "nama@binus.ac.id" : undefined}
        />
        <Field
          label="Password"
          type="password"
          value={password}
          onChange={setPassword}
          required
          minLength={mode === "daftar" ? 8 : undefined}
          autoComplete={mode === "daftar" ? "new-password" : "current-password"}
        />
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button
          disabled={busy}
          className="w-full rounded-xl bg-orange-500 py-3 font-semibold text-white hover:bg-orange-600 disabled:opacity-60"
        >
          {busy ? "Memproses…" : mode === "masuk" ? "Masuk" : "Daftar & masuk"}
        </button>
      </form>

      <button
        onClick={() => {
          setMode(mode === "masuk" ? "daftar" : "masuk");
          setError(null);
        }}
        className="mt-4 w-full text-center text-sm text-orange-600 hover:underline"
      >
        {mode === "masuk" ? "Belum punya akun? Daftar" : "Sudah punya akun? Masuk"}
      </button>

      {DEMO_MODE && mode === "masuk" && (
        <div className="mt-8 rounded-2xl bg-stone-100 p-4">
          <p className="text-sm font-semibold text-stone-700">Akun demo (untuk presentasi)</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {DEMO_ACCOUNTS.map((a) => (
              <button
                key={a.email}
                type="button"
                onClick={() => {
                  setEmail(a.email);
                  setPassword(DEMO_PASSWORD);
                }}
                className="rounded-full bg-white px-3 py-1.5 text-xs font-medium ring-1 ring-stone-200 hover:ring-orange-300"
              >
                {a.label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-stone-500">
            Setiap tenant punya akun sendiri: <code>&lt;id-tenant&gt;@kantin.test</code>.
          </p>
        </div>
      )}
    </div>
  );
}

function Field({
  label,
  onChange,
  ...props
}: { label: string; onChange: (v: string) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange">) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-stone-700">{label}</span>
      <input
        {...props}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded-xl bg-white px-3 py-2.5 outline-none ring-1 ring-stone-200 focus:ring-orange-400"
      />
    </label>
  );
}

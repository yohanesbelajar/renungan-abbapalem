"use client";

export const dynamic = "force-dynamic";

import { Suspense, useState, FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import GoogleButton from "@/components/GoogleButton";

export default function LoginPage() {
  return (
    <Suspense>
      <LoginInner />
    </Suspense>
  );
}

function LoginInner() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/";
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    setBusy(false);
    if (error) {
      const pesan = error.message.toLowerCase();
      if (pesan.includes("not confirmed")) {
        setError(
          "Email Anda belum diverifikasi. Cek kotak masuk untuk tautan verifikasi."
        );
      } else if (pesan.includes("banned")) {
        setError(
          "Akun ini dinonaktifkan oleh admin situs. Hubungi pengelola bila menurut Anda ini keliru."
        );
      } else {
        setError("Email atau kata sandi salah, atau akun belum terdaftar.");
      }
      return;
    }
    router.push(next);
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-sm px-4 py-12">
      <h1 className="text-2xl font-bold text-slate-900">Masuk</h1>
      <div className="mt-6">
        <GoogleButton next={next} />
        <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
          <span className="h-px flex-1 bg-slate-200" />
          atau dengan email
          <span className="h-px flex-1 bg-slate-200" />
        </div>
      </div>
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label htmlFor="email" className="text-sm font-medium">
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded border border-slate-300 px-3 py-3"
          />
        </div>
        <div>
          <label htmlFor="password" className="text-sm font-medium">
            Kata sandi
          </label>
          <input
            id="password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded border border-slate-300 px-3 py-3"
          />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        {info && <p className="text-sm text-green-700">{info}</p>}
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-full bg-[#9B3F76] py-3 text-white disabled:opacity-60"
        >
          {busy ? "Memproses..." : "Masuk"}
        </button>
      </form>
      <p className="mt-4 text-center text-sm">
        Belum punya akun?{" "}
        <Link href="/daftar" className="inline-flex min-h-11 min-w-11 items-center justify-center text-[#9B3F76] hover:underline">
          Daftar
        </Link>
      </p>
      <div className="mt-6 text-center text-sm">
        <button
          onClick={async () => {
            if (!email) {
              setError("Isi email Anda dulu, lalu klik lupa kata sandi.");
              return;
            }
            const { error } = await supabase.auth.resetPasswordForEmail(email);
            if (error) setError(error.message);
            else setInfo("Tautan reset kata sandi telah dikirim ke email Anda.");
          }}
          className="inline-flex min-h-11 items-center justify-center text-slate-500 hover:text-[#9B3F76] hover:underline"
        >
          Lupa kata sandi?
        </button>
      </div>
    </div>
  );
}

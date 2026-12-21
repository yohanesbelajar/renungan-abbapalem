"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const BATAS = 1000;

export default function PanelRefleksi({
  devotionId,
  slug,
  judul,
  tanggal,
  initialIsi,
  loggedIn,
}: {
  devotionId: string;
  slug: string;
  judul: string;
  tanggal: string;
  initialIsi: string;
  loggedIn: boolean;
}) {
  const router = useRouter();
  const [isi, setIsi] = useState(initialIsi);
  const [busy, setBusy] = useState(false);
  const [pesan, setPesan] = useState<string | null>(
    initialIsi.trim().length > 0 ? "Refleksi tersimpan." : null
  );
  const [gagal, setGagal] = useState(false);

  function requireLogin() {
    router.push(`/masuk?next=${encodeURIComponent(window.location.pathname)}`);
  }

  async function simpan() {
    if (!loggedIn) return requireLogin();
    if (busy) return;
    const teks = isi.trim();
    if (!teks) {
      setGagal(true);
      setPesan("Tulis dulu refleksimu sebelum menyimpan.");
      return;
    }
    setBusy(true);
    setPesan(null);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setBusy(false);
      return requireLogin();
    }
    const { error } = await supabase
      .from("refleksi")
      .upsert(
        { devotion_id: devotionId, user_id: user.id, isi: teks },
        { onConflict: "devotion_id,user_id" }
      );
    setBusy(false);
    if (error) {
      setGagal(true);
      setPesan("Belum tersimpan — coba lagi sebentar.");
      return;
    }
    setGagal(false);
    setPesan("Refleksi tersimpan.");
  }

  async function bagikan() {
    const teks = isi.trim();
    const bagian = [`✧ ${judul} — ${tanggal}`];
    if (teks) bagian.push(teks);
    const tautan = `https://sate-alpalem.xyz/saat-teduh/${slug}`;
    bagian.push(tautan);
    const isiBagikan = `${bagian.join("\n\n")}`;
    const data: ShareData = { title: judul, text: isiBagikan };
    // Bagikan web: pakai pilihan aplikasi bawaan perangkat kalau tersedia
    // (termasuk teks doa/refleksi sekaligus tautannya); kalau tidak, salin tautan.
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share(data);
        return;
      } catch (e) {
        // Pengguna menutup lembar bagikan — bukan galat
        if ((e as { name?: string })?.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(isiBagikan);
      setGagal(false);
      setPesan("Teks & tautan disalin — tempel di aplikasi mana pun.");
    } catch {
      window.open(tautan, "_blank", "noopener,noreferrer");
    }
  }

  return (
    <section className="kartu refleksi-kartu mt-8" aria-labelledby="judul-refleksi">
      <h2 id="judul-refleksi" className="refleksi-judul">
        Apa yang kamu dapat hari ini?
      </h2>
      <p className="refleksi-sub">
        Hanya tersimpan untuk akunmu sendiri.
      </p>

      <textarea
        className="refleksi-tulis"
        value={isi}
        maxLength={BATAS}
        rows={4}
        onChange={(e) => {
          setIsi(e.target.value);
          setPesan(null);
          setGagal(false);
        }}
        placeholder="Satu kalimat atau satu paragraf — apa yang mengena hari ini…"
        aria-describedby="hitung-refleksi"
      />
      <p id="hitung-refleksi" className="refleksi-hitung">
        {isi.length}/{BATAS}
      </p>

      <div className="mt-2 flex flex-wrap items-center gap-2.5">
        <button
          onClick={simpan}
          disabled={busy}
          className="btn btn-sm btn-utama"
        >
          <span>{busy ? "Menyimpan…" : "Simpan"}</span>
        </button>
        <button onClick={bagikan} className="btn btn-sm">
          <span>Bagikan</span>
        </button>
      </div>

      {pesan && (
        <p
          className={`refleksi-pesan ${gagal ? "refleksi-pesan-gagal" : "refleksi-pesan-ok"}`}
          role="status"
        >
          {!gagal && (
            <svg
              aria-hidden
              viewBox="0 0 20 20"
              width="14"
              height="14"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 10.6l3.9 3.9 8.1-8.6" />
            </svg>
          )}
          <span>{pesan}</span>
        </p>
      )}
    </section>
  );
}

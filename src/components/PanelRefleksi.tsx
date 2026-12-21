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

  function keWhatsApp() {
    const teks = isi.trim();
    const bagian = [`✧ ${judul} — ${tanggal}`];
    if (teks) bagian.push(teks);
    bagian.push(`https://sate-alpalem.xyz/saat-teduh/${slug}`);
    const url = `https://wa.me/?text=${encodeURIComponent(bagian.join("\n\n"))}`;
    window.open(url, "_blank", "noopener,noreferrer");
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
        <button onClick={keWhatsApp} className="btn btn-sm btn-wa">
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            width="16"
            height="16"
            fill="currentColor"
          >
            <path d="M12 2.2a9.7 9.7 0 0 0-8.3 14.7L2.2 21.8l5-1.3A9.7 9.7 0 1 0 12 2.2Zm0 17.7c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3a8 8 0 1 1 7 3.8Zm4.4-5.9c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.1-.2 0-.4.1-.5l.6-.7c.1-.2.1-.3 0-.5l-.8-1.8c-.2-.4-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.4-.3.3-.9 1-.9 2.3 0 1.4 1 2.7 1.1 2.9.1.2 1.9 3 4.7 4.1 2.3.9 2.8.7 3.3.7.5-.1 1.6-.7 1.8-1.3.2-.7.2-1.2.2-1.3-.1-.2-.2-.2-.4-.3Z" />
          </svg>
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

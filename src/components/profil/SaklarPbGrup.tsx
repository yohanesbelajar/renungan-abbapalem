"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

// Saklar "Tampilkan progres Bacaan PB saya di grup" di halaman Profil
// (rancangan bagian 8.2). Menulis tabel pb_visibilitas (supabase-patch-pb-grup.sql)
// lewat klien Supabase + RLS — hanya baris milik sendiri.
//
// Halaman Profil hanya merender komponen ini bila tabelnya sudah ada; kalau
// penyimpanan gagal, pilihan tidak berubah dan pesan galat muncul.

export default function SaklarPbGrup({ awal }: { awal: boolean }) {
  const [tampil, setTampil] = useState(awal);
  const [busy, setBusy] = useState(false);
  const [galat, setGalat] = useState(false);

  async function alih() {
    if (busy) return;
    const berikut = !tampil;
    setBusy(true);
    setGalat(false);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setBusy(false);
      setGalat(true);
      return;
    }
    const { error } = await supabase
      .from("pb_visibilitas")
      .upsert({ user_id: user.id, tampil: berikut }, { onConflict: "user_id" });
    if (error) {
      setGalat(true);
    } else {
      setTampil(berikut);
    }
    setBusy(false);
  }

  return (
    <div className="kartu mt-3 p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[15px] font-semibold text-plum">
            Tampilkan progres Bacaan PB saya di grup
          </p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-tinta-2">
            Anggota grup hanya melihat jumlah hari yang sudah Anda centang, bukan
            daftar tanggalnya. Bawaannya ditampilkan.
          </p>
        </div>
        <div className="flex flex-none flex-col items-center gap-1">
          <button
            type="button"
            role="switch"
            aria-checked={tampil}
            aria-label="Tampilkan progres Bacaan PB saya di grup"
            onClick={alih}
            disabled={busy}
            title={tampil ? "Disembunyikan dari grup" : "Ditampilkan di grup"}
            className={`relative inline-flex h-7 w-12 items-center rounded-full border transition ${
              tampil ? "border-transparent bg-ungu" : "border-garis bg-krem-3"
            } ${busy ? "opacity-70" : ""}`}
          >
            <span
              aria-hidden
              className={`inline-block h-5 w-5 rounded-full bg-kertas shadow transition-transform ${
                tampil ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
          <span className="text-[11px] text-tinta-3">
            {tampil ? "Ditampilkan" : "Disembunyikan"}
          </span>
        </div>
      </div>
      {galat && (
        <p role="alert" className="mt-2 text-[12.5px] text-merah">
          Gagal menyimpan pilihan. Coba lagi.
        </p>
      )}
    </div>
  );
}

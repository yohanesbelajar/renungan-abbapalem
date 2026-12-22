"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { muatSesi } from "@/lib/sesi-klien";
import {
  cariHari,
  hariIniJakarta,
  keadaanProgram,
  type HariBacaan,
} from "@/lib/bacaan-pb";

// Baris kecil di beranda selama program Bacaan PB 2027 (16 Jan – 18 Mei 2027):
//   "Bacaan PB 2027 hari ini: Matius 22 — belum dicentang / sudah ✓"
// Tanggal (WIB) dan status centang dibaca di browser — beranda tetap tidak
// menyentuh cookie di server, dan di luar rentang program barisnya tidak ada.
export default function BarisBacaanPb() {
  const [hari, setHari] = useState<HariBacaan | null>(null);
  const [sudah, setSudah] = useState(false);

  useEffect(() => {
    let batal = false;
    (async () => {
      const tgl = hariIniJakarta();
      if (keadaanProgram(tgl) !== "jalan") return;
      const h = cariHari(tgl);
      if (!h || batal) return;
      setHari(h);
      try {
        const sesi = await muatSesi();
        if (!sesi.masuk || batal) return;
        const supabase = createClient();
        const { data, error } = await supabase
          .from("pb_absen")
          .select("tanggal")
          .eq("tanggal", tgl)
          .limit(1);
        if (!error && !batal) setSudah((data?.length ?? 0) > 0);
      } catch {
        // Tanpa sesi/tabel, baris tetap tampil sebagai "belum dicentang".
      }
    })();
    return () => {
      batal = true;
    };
  }, []);

  if (!hari) return null;

  return (
    <p className="mt-4">
      <Link
        href="/bacaan-pb"
        className="inline-flex min-h-11 flex-wrap items-center gap-x-1.5 rounded-full border border-garis bg-kertas px-4 py-1.5 text-[13.5px] leading-snug text-tinta-2 shadow-kartu transition hover:border-ungu/40 hover:bg-lavender"
      >
        <span className="font-semibold text-ungu">Bacaan PB 2027 hari ini:</span>{" "}
        <span className="font-semibold text-tinta">{hari.bacaan}</span>{" "}
        <span>— {sudah ? "sudah ✓" : "belum dicentang"}</span>
      </Link>
    </p>
  );
}

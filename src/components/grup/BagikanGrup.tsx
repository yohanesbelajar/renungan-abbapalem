"use client";

import { useState } from "react";
import {
  teksBagikanGrup,
  namaBerkasKartu,
  type AnggotaBagikan,
} from "@/lib/grup-bagikan";

// Satu tombol: bagikan kartu gambar laporan grup (PNG) — teks laporan ikut sebagai keterangan.
export default function BagikanGrup({
  grupId,
  namaGrup,
  tanggal,
  anggota,
}: {
  grupId: string;
  namaGrup: string;
  tanggal: string;
  anggota: AnggotaBagikan[];
}) {
  const [sibuk, setSibuk] = useState(false);

  const teks = teksBagikanGrup({ namaGrup, tanggal, anggota });
  const berkasKartu = `/grup/${grupId}/kartu`;
  const namaBerkas = namaBerkasKartu(namaGrup);

  async function bagikan() {
    setSibuk(true);
    try {
      const res = await fetch(berkasKartu, { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const blob = await res.blob();
      const berkas = new File([blob], namaBerkas, { type: "image/png" });
      const data: ShareData = {
        files: [berkas],
        title: `Laporan ${namaGrup}`,
        text: teks,
      };
      if (typeof navigator !== "undefined" && navigator.canShare?.(data)) {
        await navigator.share(data);
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = namaBerkas;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
      }
    } catch {
      // Gagal menyiapkan/membagikan → buka kartu di tab baru supaya bisa disimpan manual.
      window.open(berkasKartu, "_blank", "noopener");
    } finally {
      setSibuk(false);
    }
  }

  return (
    <section
      data-bagikan-grup
      className="mt-4 rounded-2xl border border-garis-tipis bg-kertas px-4 py-3.5"
    >
      <button
        type="button"
        data-kartu
        onClick={bagikan}
        disabled={sibuk}
        className="btn btn-sm btn-utama w-full sm:w-auto"
      >
        {sibuk ? "Menyiapkan…" : "Bagikan laporan"}
      </button>
      <p className="mt-2 text-[13px] text-tinta-2">
        Mengirim kartu laporan grup (gambar) beserta keterangannya — pilih
        aplikasi tujuan saat dibagikan.
      </p>
    </section>
  );
}

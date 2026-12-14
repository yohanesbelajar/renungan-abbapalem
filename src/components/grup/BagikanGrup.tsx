"use client";

import { useState } from "react";
import {
  teksBagikanGrup,
  namaBerkasKartu,
  type AnggotaBagikan,
} from "@/lib/grup-bagikan";

// Tombol berbagi laporan grup: teks siap kirim ke WhatsApp + kartu gambar PNG.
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
  const [tersalin, setTersalin] = useState(false);
  const [sibuk, setSibuk] = useState(false);

  const teks = teksBagikanGrup({ namaGrup, tanggal, anggota });
  const tautanWa = `https://wa.me/?text=${encodeURIComponent(teks)}`;
  const berkasKartu = `/grup/${grupId}/kartu`;
  const namaBerkas = namaBerkasKartu(namaGrup);

  async function salin() {
    try {
      await navigator.clipboard.writeText(teks);
      setTersalin(true);
      setTimeout(() => setTersalin(false), 2000);
    } catch {
      setTersalin(false);
    }
  }

  async function bagikanKartu() {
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
      <p className="label-kecil text-ungu">Bagikan laporan</p>
      <div className="mt-2.5 flex flex-wrap gap-2">
        <a
          data-wa
          href={tautanWa}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-sm btn-utama"
        >
          Kirim ke WhatsApp
        </a>
        <button
          type="button"
          data-kartu
          onClick={bagikanKartu}
          disabled={sibuk}
          className="btn btn-sm btn-sekunder"
        >
          {sibuk ? "Menyiapkan…" : "Kartu gambar"}
        </button>
        <button type="button" data-salin onClick={salin} className="btn btn-sm btn-halus">
          {tersalin ? "Tersalin ✓" : "Salin teks"}
        </button>
      </div>
    </section>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { muatSesi, type Sesi } from "@/lib/sesi-klien";

// Tombol akun di bilah atas. Server tidak tahu status login (itu yang membuat
// halaman jadi no-store), jadi tombol ini mulai sebagai "Masuk" lalu berganti
// setelah sesi terbaca di browser. Lebar dikunci supaya tata letak tidak geser.
export default function HeaderAkun() {
  const [sesi, setSesi] = useState<Sesi | null>(null);

  useEffect(() => {
    let batal = false;
    muatSesi().then((s) => {
      if (!batal) setSesi(s);
    });
    return () => {
      batal = true;
    };
  }, []);

  return (
    <span className="inline-flex items-center gap-1">
      {/* Tombol masuk/keluar akun di kepala. Jo (21 Des 2026): web ini cuma
          punya 2 menu utama — Renungan dan Menu; Profil ada di dalam tab Menu.
          Jadi di kepala cukup "Masuk" saat belum masuk, dan saat sudah masuk
          tak ada tautan lain (ikon keluar akun tidak perlu: logout ada di /profil). */}
      {sesi?.masuk ? (
        /* Sudah masuk: kepala TIDAK diberi tautan "Profil" — Profil ada di tab
           Menu. Yang tersisa hanya tombol Masuk saat belum masuk. Icon keluar
           akun ada di /profil (LogoutButton). */
        null
      ) : (
        <Link
          href="/masuk"
          aria-busy={sesi === null}
          className="btn btn-utama btn-sm ml-1 min-w-[76px]"
        >
          Masuk
        </Link>
      )}
    </span>
  );
}

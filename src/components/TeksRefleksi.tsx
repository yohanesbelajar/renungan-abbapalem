// Teks refleksi yang ditampilkan: rujukan ayat (mis. "Matius 5:3-12") menjadi
// tautan bergaris bawah ke halaman Alkitab. Selalu elemen React biasa — tidak
// ada HTML dari pengguna yang disisipkan, jadi aman dari script/HTML asing.

import Link from "next/link";
import type { DaftarKitab } from "@/lib/alkitab";
import { pecahRefleksi, urlAyat } from "@/lib/ayat-refleksi";

export default function TeksRefleksi({
  teks,
  daftar,
  className,
}: {
  teks: string;
  daftar: DaftarKitab[];
  className?: string;
}) {
  const bagian = pecahRefleksi(teks, daftar);
  return (
    <p className={className}>
      {bagian.map((b, i) =>
        b.jenis === "tautan" ? (
          <Link
            key={i}
            href={urlAyat(b.kode, b.pasal)}
            className="refleksi-ayat"
            aria-label={`Baca ${b.nama} pasal ${b.pasal} di Alkitab`}
          >
            {b.teks}
          </Link>
        ) : (
          <span key={i}>{b.teks}</span>
        ),
      )}
    </p>
  );
}

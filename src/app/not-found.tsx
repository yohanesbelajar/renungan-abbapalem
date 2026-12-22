import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Halaman tidak ditemukan",
};

// Halaman 404 buatan sendiri — hanya tampil saat alamat tidak ada.
export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-20 text-center">
      <p className="label-kecil text-ungu">404</p>
      <h1 className="judul-rapat-sm mt-2 text-[28px] text-plum">
        Halaman tidak ditemukan
      </h1>
      <p className="mt-3 text-[15.5px] leading-relaxed text-tinta-2">
        Alamat yang Anda buka tidak ada atau sudah dipindahkan. Periksa kembali
        tautannya, atau telusuri arsip saat teduh.
      </p>
      <Link href="/" className="btn btn-utama mt-7">
        Kembali ke beranda
      </Link>
    </div>
  );
}

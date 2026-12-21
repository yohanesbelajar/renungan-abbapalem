"use client";

import Link from "next/link";

// Halaman galat buatan sendiri — hanya tampil saat halaman gagal dirender.
export default function Galat({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-20 text-center">
      <p className="label-kecil text-ungu">Galat</p>
      <h1 className="judul-rapat-sm mt-2 text-[28px] text-plum">
        Halaman gagal dimuat
      </h1>
      <p className="mt-3 text-[15.5px] leading-relaxed text-tinta-2">
        Terjadi kendala saat memuat halaman ini. Silakan coba lagi sebentar
        lagi, atau kembali ke beranda.
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <button type="button" onClick={reset} className="btn btn-utama">
          Coba lagi
        </button>
        <Link href="/" className="tautan-editorial">
          Kembali ke beranda
        </Link>
      </div>
    </div>
  );
}

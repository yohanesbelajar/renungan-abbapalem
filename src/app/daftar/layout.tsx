import type { Metadata } from "next";
import type { ReactNode } from "react";

// Judul tab khusus untuk halaman daftar (audit 22 Des 2026, R4).
export const metadata: Metadata = {
  title: "Daftar",
  description: "Buat akun Abbalove Palem — Saat Teduh untuk menandai bacaan dan menyimpan refleksi.",
};

export default function DaftarLayout({ children }: { children: ReactNode }) {
  return children;
}

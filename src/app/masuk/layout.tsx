import type { Metadata } from "next";
import type { ReactNode } from "react";

// Judul tab khusus untuk halaman masuk (audit 22 Des 2026, R4).
export const metadata: Metadata = {
  title: "Masuk",
  description: "Masuk ke akun Abbalove Palem — Saat Teduh untuk menandai bacaan dan menyimpan refleksi.",
};

export default function MasukLayout({ children }: { children: ReactNode }) {
  return children;
}

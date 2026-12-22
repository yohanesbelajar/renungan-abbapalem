import type { Metadata } from "next";
import BacaanPb from "@/components/bacaan-pb/BacaanPb";

// Halaman statis: data jadwal ikut di bundel (src/data/bacaan-pb-2027.json),
// sesi & centang dibaca di browser — tidak ada cookie/searchParams di server,
// jadi HTML-nya bisa di-cache CDN seperti halaman statis lain.
export const metadata: Metadata = {
  title: "Bacaan PB 2027",
  description:
    "Jadwal membaca seluruh Perjanjian Baru dalam 123 hari, 16 Januari – 18 Mei 2027, dengan centang harian.",
};

export default function HalamanBacaanPb() {
  return <BacaanPb />;
}

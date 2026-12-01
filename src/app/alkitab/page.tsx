import type { Metadata } from "next";
import { Suspense } from "react";
import Alkitab from "@/components/alkitab/Alkitab";

export const metadata: Metadata = {
  title: "Alkitab",
  description:
    "Baca Alkitab Terjemahan Baru (TB) dan Bahasa Indonesia Masa Kini (BIMK), dengan suara yang membacakan pasal.",
};

export default function HalamanAlkitab() {
  return (
    <Suspense
      fallback={<div className="mx-auto max-w-3xl px-4 py-10 text-[14px] text-tinta-3">Memuat Alkitab…</div>}
    >
      <Alkitab />
    </Suspense>
  );
}

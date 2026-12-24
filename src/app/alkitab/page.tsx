import type { Metadata } from "next";
import { Suspense } from "react";
import Alkitab, { KerangkaAlkitab } from "@/components/alkitab/Alkitab";

export const metadata: Metadata = {
  title: "Alkitab",
  description:
    "Baca Alkitab Terjemahan Baru (TB) dan Bahasa Indonesia Masa Kini (BIMK), dengan suara yang membacakan pasal.",
};

export default function HalamanAlkitab() {
  return (
    <Suspense fallback={<KerangkaAlkitab />}>
      <Alkitab />
    </Suspense>
  );
}

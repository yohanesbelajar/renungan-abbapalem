import type { NextConfig } from "next";

// Beranda dan arsip membaca `searchParams` (?tab=menu, ?tahun=, ?bulan=, ?cari=),
// jadi Next 16 merendernya per permintaan dan memasang `private, no-cache,
// no-store` — tidak pernah masuk cache CDN. Data di dalamnya sudah di-cache
// (lib/beranda.ts, lib/arsip.ts, lib/publik.ts, 300 dtk) dan halaman ini tidak
// memuat apa pun yang khas per pengunjung (status sesi dibaca di browser),
// jadi hasil rendernya aman di-cache CDN selama 300 dtk. Header ini dipasang
// di sini (bukan di middleware) supaya hanya mengenai dua jalur ini; Next
// tidak menimpa Cache-Control yang sudah terpasang (sendRenderResult).
//
// PENTING (22 Des 2026): Vercel menimpa Cache-Control untuk respons fungsi
// dinamis menjadi `private, no-cache, no-store` — aturan `Cache-Control` di
// atas bekerja di lokal tetapi tidak berlaku di produksi. Vercel membaca
// `Vercel-CDN-Cache-Control` (didahulukan) / `CDN-Cache-Control` untuk cache
// CDN-nya, jadi kedua header itu dipasang bersamaan.
const CACHE_CDN = [
  { key: "Cache-Control", value: "public, s-maxage=300, stale-while-revalidate=3600" },
  { key: "Vercel-CDN-Cache-Control", value: "public, s-maxage=300, stale-while-revalidate=3600" },
  { key: "CDN-Cache-Control", value: "public, s-maxage=300, stale-while-revalidate=3600" },
];

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: false,
  async headers() {
    return [
      { source: "/", headers: CACHE_CDN },
      { source: "/arsip", headers: CACHE_CDN },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: false,
  // Beranda dan arsip membaca `searchParams` (?tab=menu, ?tahun=, ?bulan=, ?cari=),
  // jadi Next 16 merendernya per permintaan dan memasang `private, no-cache,
  // no-store` — tidak pernah masuk cache CDN. Data di dalamnya sudah di-cache
  // (lib/beranda.ts, lib/arsip.ts, lib/publik.ts, 300 dtk) dan halaman ini tidak
  // memuat apa pun yang khas per pengunjung (status sesi dibaca di browser),
  // jadi hasil rendernya aman di-cache CDN selama 300 dtk. Header ini dipasang
  // di sini (bukan di middleware) supaya hanya mengenai dua jalur ini; Next
  // tidak menimpa Cache-Control yang sudah terpasang (sendRenderResult).
  async headers() {
    return [
      {
        source: "/",
        headers: [
          {
            key: "Cache-Control",
            value: "public, s-maxage=300, stale-while-revalidate=3600",
          },
        ],
      },
      {
        source: "/arsip",
        headers: [
          {
            key: "Cache-Control",
            value: "public, s-maxage=300, stale-while-revalidate=3600",
          },
        ],
      },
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

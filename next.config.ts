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

// Header keamanan dasar (audit 22 Des 2026, S4). CSP memakai 'unsafe-inline'
// untuk skrip gaya Next (skrip anti-kedip tema di layout + data streaming);
// tidak ada sumber luar selain Supabase (auth, REST, realtime). Kalau nanti
// ada skrip/gambar pihak ketiga, tambahkan host-nya di sini.
const KEAMANAN = [
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https://*.supabase.co",
      "media-src 'self' blob: https://*.supabase.co",
      "font-src 'self' data:",
      "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
    ].join("; "),
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: false,
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/", headers: CACHE_CDN },
      { source: "/arsip", headers: CACHE_CDN },
      // Halaman edisi sudah tidak memanggil sesi di server (komponen klien
      // membaca hati/selesai/refleksi), jadi aman di-cache CDN seperti beranda.
      { source: "/saat-teduh/:slug", headers: CACHE_CDN },
      { source: "/(.*)", headers: KEAMANAN },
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

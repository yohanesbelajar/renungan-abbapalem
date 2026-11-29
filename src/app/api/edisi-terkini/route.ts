// Edisi terbit terbaru — dipakai "penyegar edisi" di HP.
//
// Latar masalah (Jo, 29 Nov 2026): saat aplikasi (WebAPK/PWA) dibuka dari latar,
// Android memunculkan lagi halaman yang terakhir tampil tanpa memuat ulang —
// jadi yang terlihat masih saat teduh kemarin. Halaman beranda juga bisa
// tersaji dari cache CDN/ISR hingga beberapa menit.
//
// Endpoint ini sengaja KECIL dan selalu segar: satu baris terbit terbaru
// (tanggal, slug, judul). Komponen klien membandingkannya dengan tanggal yang
// tercetak di halaman; kalau berbeda, halaman disegarkan.
//
// Jangan pernah mengembalikan edisi bertanggal masa depan — pengunjung tidak
// boleh "mengintip" edisi yang belum waktunya terbit.
import { NextResponse } from "next/server";
import { anonClient } from "@/lib/supabase/anon";
import { todayJakarta } from "@/lib/dates";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const TANPA_CACHE = { "Cache-Control": "no-store, max-age=0" };

export async function GET() {
  const db = anonClient();
  const { data, error } = await db
    .from("devotions")
    .select("slug, devotion_date, title")
    .eq("status", "published")
    .lte("devotion_date", todayJakarta())
    .order("devotion_date", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { galat: "gagal membaca edisi terbaru" },
      { status: 502, headers: TANPA_CACHE }
    );
  }

  return NextResponse.json(
    data
      ? { tanggal: data.devotion_date, slug: data.slug, judul: data.title }
      : null,
    { headers: TANPA_CACHE }
  );
}

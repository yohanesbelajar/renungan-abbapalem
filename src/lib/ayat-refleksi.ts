// Pengenal ayat Alkitab untuk kolom refleksi ("Apa yang kamu dapat hari ini?").
// Semua fungsi murni dan deterministik: tanpa AI, tanpa jaringan, tanpa server.
//
// Dua tugas:
//   1. pecahRefleksi()  — mengubah teks refleksi menjadi potongan teks/tautan.
//      Dipakai saat menampilkan (pratinjau & /profil); teks asli tidak diubah.
//   2. cariPemicu() / saringKitab() / pilihKitab() — saran kitab saat mengetik "/".
//
// Daftar 66 kitab (nama + kode + jumlah pasal) diberikan pemanggil dari
// public/alkitab/daftar.json, sumber yang sama dengan halaman /alkitab.

import type { DaftarKitab } from "./alkitab";

export type PotonganRefleksi =
  | { jenis: "teks"; teks: string }
  | {
      jenis: "tautan";
      teks: string; // teks persis seperti yang diketik (mis. "Matius 5:3-12")
      kode: string; // kode kitab dari daftar.json (mis. "Mat")
      nama: string; // nama resmi kitab (mis. "Matius")
      pasal: number;
    };

export type Pemicu = {
  mulai: number; // indeks "/" di teks
  akhir: number; // posisi kursor
  kueri: string; // huruf setelah "/" sampai kursor
};

/** Bentuk pembanding nama kitab: huruf kecil, tanpa spasi/tanda hubung. */
export function normalKitab(teks: string): string {
  return teks.toLowerCase().replace(/[\s\-–—]+/g, "");
}

function lolosRegex(teks: string): string {
  return teks.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Nama kitab boleh ditulis dengan spasi atau tanda hubung apa pun di antara
// katanya ("Hakim-hakim", "Hakim hakim"); huruf besar/kecil tidak dipedulikan.
function polaNama(nama: string): string {
  return nama
    .split(/[\s\-–—]+/)
    .map(lolosRegex)
    .join("[\\s\\-]+");
}

type Siap = { re: RegExp; peta: Map<string, DaftarKitab> };

const siapCache = new WeakMap<DaftarKitab[], Siap>();

function siapkan(daftar: DaftarKitab[]): Siap {
  const ada = siapCache.get(daftar);
  if (ada) return ada;
  const peta = new Map<string, DaftarKitab>();
  for (const b of daftar) peta.set(normalKitab(b.nama), b);
  // Nama terpanjang lebih dulu supaya "1 Yohanes" menang atas "Yohanes".
  const alt = [...daftar]
    .sort((a, b) => b.nama.length - a.nama.length)
    .map((b) => polaNama(b.nama))
    .join("|");
  const re = new RegExp(
    `(?<![\\p{L}\\p{N}])(${alt})[ \\t]+(\\d{1,3})(?::(\\d{1,3})(?:[ \\t]*[,\\-–—][ \\t]*\\d{1,3})*)?(?![\\d:])`,
    "giu",
  );
  const hasil = { re, peta };
  siapCache.set(daftar, hasil);
  return hasil;
}

/**
 * Pecah teks refleksi menjadi potongan teks biasa dan tautan ayat.
 * Menggabungkan semua potongan ".teks" selalu menghasilkan teks asli apa adanya.
 */
export function pecahRefleksi(teks: string, daftar: DaftarKitab[]): PotonganRefleksi[] {
  if (!teks) return [];
  const { re, peta } = siapkan(daftar);
  re.lastIndex = 0;
  const keluar: PotonganRefleksi[] = [];
  let terakhir = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(teks)) !== null) {
    if (m[0].length === 0) {
      re.lastIndex++;
      continue;
    }
    const kitab = peta.get(normalKitab(m[1]));
    const pasal = parseInt(m[2], 10);
    // Pasal wajib ada di kitab itu (1..jumlah pasal); kalau tidak, biarkan teks.
    if (!kitab || pasal < 1 || pasal > kitab.pasal) continue;
    if (m.index > terakhir) keluar.push({ jenis: "teks", teks: teks.slice(terakhir, m.index) });
    keluar.push({
      jenis: "tautan",
      teks: m[0],
      kode: kitab.kode,
      nama: kitab.nama,
      pasal,
    });
    terakhir = m.index + m[0].length;
  }
  if (terakhir < teks.length) keluar.push({ jenis: "teks", teks: teks.slice(terakhir) });
  return keluar;
}

/** Alamat halaman Alkitab untuk satu pasal (sama dengan yang dibaca Alkitab.tsx). */
export function urlAyat(kode: string, pasal: number): string {
  const q = new URLSearchParams({ kitab: kode, pasal: String(pasal) });
  return `/alkitab?${q.toString()}`;
}

// Karakter yang boleh berada tepat sebelum "/" agar dianggap awal perintah.
const PEMISAH_SEBELUM = /[\s(\[{.,;:!?"'“”‘’«»\-–—]/;
// Isi perintah "/..." yang masih dianggap sedang memilih kitab.
const POLA_KUERI = /^[\p{L}\p{N} .]*$/u;

/**
 * Kenali perintah "/" yang sedang diketik pada posisi kursor.
 * null = tidak ada perintah (mis. "/" di tengah kata, atau sudah ada tanda baca).
 */
export function cariPemicu(teks: string, kursor: number): Pemicu | null {
  const pos = Math.max(0, Math.min(kursor, teks.length));
  if (pos === 0) return null;
  const i = teks.lastIndexOf("/", pos - 1);
  if (i < 0) return null;
  if (i > 0 && !PEMISAH_SEBELUM.test(teks[i - 1])) return null;
  const kueri = teks.slice(i + 1, pos);
  if (!POLA_KUERI.test(kueri)) return null;
  // "/ " (spasi setelah garis miring) = pengguna lanjut menulis biasa.
  if (/^\s/.test(kueri)) return null;
  return { mulai: i, akhir: pos, kueri };
}

/** Daftar kitab yang cocok dengan kueri (tanpa huruf = semua 66, urut daftar). */
export function saringKitab(daftar: DaftarKitab[], kueri: string): DaftarKitab[] {
  const q = normalKitab(kueri);
  if (!q) return daftar.slice();
  return daftar.filter((b) => normalKitab(b.nama).startsWith(q));
}

/** Ganti "/..." dengan nama kitab lengkap + spasi, kursor tepat sesudah spasi. */
export function pilihKitab(
  teks: string,
  pemicu: Pemicu,
  nama: string,
): { teks: string; kursor: number } {
  const sebelum = teks.slice(0, pemicu.mulai);
  const sesudah = teks.slice(pemicu.akhir);
  const spasi = sesudah.length === 0 || !/^\s/.test(sesudah) ? " " : "";
  return {
    teks: sebelum + nama + spasi + sesudah,
    kursor: sebelum.length + nama.length + spasi.length,
  };
}

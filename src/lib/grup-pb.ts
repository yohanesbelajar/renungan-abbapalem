// Pembantu integrasi Bacaan PB ke halaman grup (rancangan bagian 8.2).
//
// Data berasal dari RPC komunitas_progres_pb() (supabase-patch-pb-grup.sql).
// Kalau patch belum dijalankan, halaman memanggil RPC, menerima galat, dan
// bagian PB tidak ditampilkan — tidak ada halaman yang rusak.

import { TOTAL_HARI } from "./bacaan-pb";

export type ProgresPb = {
  grup_id: string;
  user_id: string;
  /** null = anggota memilih menyembunyikan progresnya. */
  pb_selesai: number | null;
  pb_hari_ini: boolean;
  pb_tampil: boolean;
  /** Hari jadwal yang sudah dicentang minimal satu anggota (gabungan). */
  pb_bersama: number;
};

export type AnggotaPb = {
  user_id: string;
  nama: string;
  tampil: boolean;
  selesai: number | null;
  hariIni: boolean;
};

/** Susun data PB satu grup dari baris RPC + daftar anggota (untuk nama & inisial). */
export function susunProgresPb(
  baris: ProgresPb[],
  anggota: { user_id: string; nama: string }[]
): {
  daftar: AnggotaPb[];
  tampil: AnggotaPb[];
  bersama: number;
  hariIni: number;
  palingJauh: AnggotaPb | null;
} {
  const nama = new Map(anggota.map((a) => [a.user_id, a.nama]));
  const daftar: AnggotaPb[] = baris.map((b) => ({
    user_id: b.user_id,
    nama: nama.get(b.user_id) ?? "?",
    tampil: b.pb_tampil,
    selesai: b.pb_tampil ? b.pb_selesai : null,
    hariIni: b.pb_tampil && b.pb_hari_ini,
  }));
  const tampil = daftar.filter((a) => a.tampil);
  const bersama = baris.length > 0 ? Math.max(...baris.map((b) => b.pb_bersama ?? 0)) : 0;
  const hariIni = tampil.filter((a) => a.hariIni).length;
  // Satu nama saja yang paling jauh — tanpa nomor urut, tanpa peringkat.
  const palingJauh =
    [...tampil]
      .filter((a) => (a.selesai ?? 0) > 0)
      .sort((a, b) => (b.selesai ?? 0) - (a.selesai ?? 0))[0] ?? null;
  return { daftar, tampil, bersama, hariIni, palingJauh };
}

// Tonggak bersama — hanya tulisan, tanpa notifikasi, tanpa peringkat.
const TONGGAK_PB: { batas: number; teks: string }[] = [
  { batas: TOTAL_HARI, teks: "Semua 123 hari sudah dilewati bersama." },
  { batas: 93, teks: "Tiga perempat jalan! 93 dari 123 hari sudah dilewati bersama." },
  { batas: 62, teks: "Separuh jalan! 62 dari 123 hari sudah dilewati bersama." },
  { batas: 31, teks: "Seperempat jalan! 31 dari 123 hari sudah dilewati bersama." },
];

/** Tonggak terdekat yang sudah dicapai (atau null). */
export function tonggakPb(bersama: number): string | null {
  return TONGGAK_PB.find((t) => bersama >= t.batas)?.teks ?? null;
}

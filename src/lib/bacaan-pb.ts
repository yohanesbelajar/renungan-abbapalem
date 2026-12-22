// Data & util Bacaan PB 2027.
//
// Jadwal berasal dari Excel Ezra (Jadwal_Baca_Seluruh_PB_2027_REVISI.xlsx) yang
// pernah diubah sekali oleh scripts/buat-jadwal-pb.py menjadi
// src/data/bacaan-pb-2027.json: 123 hari, 16 Januari – 18 Mei 2027, 260 pasal,
// 27 kitab, 7.957 ayat.
//
// Semua fungsi di sini murni (tanpa server/browser khusus) supaya bisa dipakai
// halaman statis (/bacaan-pb) maupun komponen klien.

import data from "@/data/bacaan-pb-2027.json";

export type KitabBacaan = { nama: string; kode: string; pasal: number[] };

export type HariBacaan = {
  hari: number;
  /** YYYY-MM-DD, waktu WIB */
  tanggal: string;
  hariNama: string;
  bacaan: string;
  pasal: number;
  ayat: number;
  periode: string;
  kitab: KitabBacaan[];
};

export const JADWAL_PB: HariBacaan[] = data as HariBacaan[];
export const TOTAL_HARI = 123;
export const TANGGAL_MULAI = "2027-01-16";
export const TANGGAL_SELESAI = "2027-05-18";

/** Keadaan program untuk sebuah tanggal (YYYY-MM-DD, WIB). */
export type KeadaanProgram = "sebelum" | "jalan" | "selesai";

export function keadaanProgram(tanggal: string): KeadaanProgram {
  if (tanggal < TANGGAL_MULAI) return "sebelum";
  if (tanggal > TANGGAL_SELESAI) return "selesai";
  return "jalan";
}

/** Hari bacaan yang tanggalnya sama dengan `tanggal` (YYYY-MM-DD). */
export function cariHari(tanggal: string): HariBacaan | null {
  // Tanggal urut dan berurutan — pencarian langsung lewat selisih hari.
  const awal = Date.parse(TANGGAL_MULAI + "T00:00:00Z");
  const t = Date.parse(tanggal + "T00:00:00Z");
  if (Number.isNaN(t)) return null;
  const indeks = Math.round((t - awal) / 86_400_000);
  const h = JADWAL_PB[indeks];
  return h && h.tanggal === tanggal ? h : null;
}

/** Hari-hari di sekitar sebuah hari: `jangkauan` sebelum dan `jangkauan` sesudah. */
export function hariSekitar(hari: HariBacaan, jangkauan = 3): { sebelum: HariBacaan[]; sesudah: HariBacaan[] } {
  const i = hari.hari - 1;
  return {
    sebelum: JADWAL_PB.slice(Math.max(0, i - jangkauan), i),
    sesudah: JADWAL_PB.slice(i + 1, i + 1 + jangkauan),
  };
}

/** "16 Januari 2027" dari "2027-01-16" — dihitung UTC supaya tidak bergeser. */
export function tanggalPanjang(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const bulan = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember",
  ];
  return `${d} ${bulan[m - 1]} ${y}`;
}

/** "16 Jan" — bentuk pendek untuk baris daftar. */
export function tanggalPendek(iso: string): string {
  const [, m, d] = iso.split("-").map(Number);
  const bulan = [
    "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
    "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
  ];
  return `${d} ${bulan[m - 1]}`;
}

/** "Januari 2027" dari "2027-01" — kepala kelompok daftar lengkap. */
export function namaBulan(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  const bulan = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember",
  ];
  return `${bulan[m - 1]} ${y}`;
}

/** Apakah hari itu termasuk pekan Lebaran (1 pasal/hari). */
export function hariLebaran(h: HariBacaan): boolean {
  return h.periode !== "Normal";
}

/** Tautan ke pembaca Alkitab untuk satu pasal. */
export function tautanPasal(kode: string, pasal: number): string {
  return `/alkitab?kitab=${encodeURIComponent(kode)}&pasal=${pasal}`;
}

/** Persentase selesai (0–100), dibulatkan ke bilangan bulat terdekat. */
export function persenSelesai(selesai: number): number {
  return Math.round((selesai / TOTAL_HARI) * 100);
}

/** Tanggal hari ini menurut WIB, format YYYY-MM-DD. */
export function hariIniJakarta(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

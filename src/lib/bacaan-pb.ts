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
/** Mulai tanggal ini tombol absen sudah bisa dipakai (perintah Jo, 22 Des 2026),
 *  walaupun bacaan hari pertama baru jatuh pada TANGGAL_MULAI. Jadwal 123 hari
 *  tidak berubah — hanya pembukaan absennya yang maju. */
export const TANGGAL_ABSEN_BUKA = "2027-01-01";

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

// ---------------------------------------------------------------------------
// Laporan bacaan pribadi (rancangan bagian 8.1)
// ---------------------------------------------------------------------------

const HARI_PENDEK = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

/** Tambah/kurangi hari pada tanggal YYYY-MM-DD (dihitung UTC supaya tidak bergeser). */
export function tambahHari(iso: string, n: number): string {
  const t = Date.parse(iso + "T00:00:00Z");
  return new Date(t + n * 86_400_000).toISOString().slice(0, 10);
}

/** Jumlah pasal tiap kitab menurut jadwal (pasal terakhir yang muncul = jumlah pasal). */
const PASAL_KITAB: Map<string, number> = (() => {
  const peta = new Map<string, number>();
  for (const h of JADWAL_PB) {
    for (const k of h.kitab) {
      const terakhir = k.pasal[k.pasal.length - 1] ?? 0;
      peta.set(k.nama, Math.max(peta.get(k.nama) ?? 0, terakhir));
    }
  }
  return peta;
})();

export type BulanLaporan = {
  ym: string;
  nama: string;
  selesai: number;
  total: number;
  /** Bulan yang belum berjalan — diredupkan di tampilan. */
  belumBerjalan: boolean;
};

export type HariLaporan = {
  tanggal: string;
  hariNama: string;
  angka: number;
  dicentang: boolean;
  hariIni: boolean;
  dalamJadwal: boolean;
};

export type KitabLaporan = {
  nama: string;
  selesai: number;
  total: number;
};

export type LaporanPb = {
  status: KeadaanProgram;
  /** Jumlah hari jadwal yang sudah dicentang. */
  selesai: number;
  persen: number;
  /** Hari beruntun yang dicentang sampai hari ini (bila hari ini belum, sampai kemarin). */
  beruntun: number;
  /** Hari jadwal sebelum hari ini yang belum dicentang. Negatif = lebih maju. */
  sisa: number;
  /** Hari jadwal yang tidak dicentang sampai program selesai (rekap akhir). */
  terlewat: number;
  bulan: BulanLaporan[];
  tujuhHari: HariLaporan[];
  kitab: KitabLaporan | null;
};

/**
 * Hitung laporan bacaan pribadi dari daftar tanggal yang dicentang.
 * Hanya tanggal yang ada di jadwal yang dihitung (tanggal lain diabaikan).
 */
export function hitungLaporan(
  tanggal: string,
  selesai: ReadonlySet<string>
): LaporanPb {
  const status = keadaanProgram(tanggal);
  const valid = new Set(
    JADWAL_PB.filter((h) => selesai.has(h.tanggal)).map((h) => h.tanggal)
  );
  const jumlah = valid.size;

  // Per bulan (nama bulan mengikuti namaBulan, mis. "Januari 2027").
  const petaBulan = new Map<string, { total: number; selesai: number }>();
  for (const h of JADWAL_PB) {
    const ym = h.tanggal.slice(0, 7);
    const isi = petaBulan.get(ym) ?? { total: 0, selesai: 0 };
    isi.total += 1;
    if (valid.has(h.tanggal)) isi.selesai += 1;
    petaBulan.set(ym, isi);
  }
  const bulanSekarang = tanggal.slice(0, 7);
  const bulan: BulanLaporan[] = [...petaBulan.entries()].map(([ym, isi]) => ({
    ym,
    nama: namaBulan(ym),
    selesai: isi.selesai,
    total: isi.total,
    belumBerjalan: status === "jalan" && ym > bulanSekarang,
  }));

  const hariIni = cariHari(tanggal);

  // Hari jadwal yang sudah lewat (sebelum hari ini).
  const lewat = JADWAL_PB.filter((h) => h.tanggal < tanggal);
  const lewatSelesai = lewat.filter((h) => valid.has(h.tanggal)).length;
  const sisa =
    status === "jalan" ? lewat.length - lewatSelesai : 0;

  // Beruntun: hari berurutan menurut jadwal yang dicentang. Hari ini belum
  // dicentang tidak dianggap putus — hitungan berhenti di kemarin.
  let beruntun = 0;
  if (status === "jalan" && hariIni) {
    let i = hariIni.hari - 1;
    if (!valid.has(hariIni.tanggal)) i -= 1;
    while (i >= 0 && valid.has(JADWAL_PB[i].tanggal)) {
      beruntun += 1;
      i -= 1;
    }
  }

  // Tujuh hari terakhir (termasuk hari ini), dihitung WIB.
  const tujuhHari: HariLaporan[] = [];
  if (status === "jalan") {
    for (let n = 6; n >= 0; n -= 1) {
      const t = tambahHari(tanggal, -n);
      const h = cariHari(t);
      tujuhHari.push({
        tanggal: t,
        hariNama: HARI_PENDEK[new Date(t + "T00:00:00Z").getUTCDay()],
        angka: Number(t.slice(8, 10)),
        dicentang: valid.has(t),
        hariIni: t === tanggal,
        dalamJadwal: h !== null,
      });
    }
  }

  // Kitab yang sedang dibaca: kitab terakhir dari hari terakhir yang dicentang
  // (tidak melewati hari ini).
  let kitab: KitabLaporan | null = null;
  if (status === "jalan") {
    const terakhir = [...valid].filter((t) => t <= tanggal).sort().pop();
    const h = terakhir ? cariHari(terakhir) : null;
    if (h && h.kitab.length > 0) {
      const k = h.kitab[h.kitab.length - 1];
      let sudah = 0;
      for (const hv of JADWAL_PB) {
        if (!valid.has(hv.tanggal)) continue;
        for (const kk of hv.kitab) {
          if (kk.nama === k.nama) sudah += kk.pasal.length;
        }
      }
      const totalPasal = PASAL_KITAB.get(k.nama) ?? 0;
      kitab = {
        nama: k.nama,
        selesai: Math.min(sudah, totalPasal),
        total: totalPasal,
      };
    }
  }

  return {
    status,
    selesai: jumlah,
    persen: persenSelesai(jumlah),
    beruntun,
    sisa,
    terlewat: status === "selesai" ? TOTAL_HARI - jumlah : 0,
    bulan,
    tujuhHari,
    kitab,
  };
}

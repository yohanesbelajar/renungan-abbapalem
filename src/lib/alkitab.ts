// Pembantu halaman Alkitab: daftar kitab, memuat teks, dan membagi pasal
// menjadi potongan audio yang wajar (≤ 1200 karakter per permintaan TTS).

export type Versi = "tb" | "bimk";

export type DaftarKitab = {
  kode: string;
  nama: string;
  pasal: number;
};

export type Kitab = {
  nama: string;
  kode: string;
  pasal: string[][];
};

export type Potongan = {
  dari: number; // indeks ayat (0-based, inklusif)
  sampai: number; // indeks ayat (0-based, inklusif)
  karakter: number;
};

export const KREDIT: Record<Versi, string> = {
  tb: "Dikutip dari ALKITAB (TB) © LAI 1974",
  bimk: "ALKITAB Bahasa Indonesia Masa Kini © LAI 1985",
};

export const NAMA_VERSI: Record<Versi, string> = {
  tb: "Terjemahan Baru",
  bimk: "Bahasa Indonesia Masa Kini",
};

// Potongan dibuat pendek: mesin TTS menyintesis ±1,4× durasi audio, jadi tiap
// permintaan harus selesai jauh di bawah batas 60 detik fungsi Vercel.
const MAKS_KARAKTER = 450;

export function folderTeks(versi: Versi) {
  return versi === "tb" ? "/alkitab" : "/alkitab-bimk";
}

export function buatPotongan(ayat: string[]): Potongan[] {
  const hasil: Potongan[] = [];
  let mulai = 0;
  let karakter = 0;
  for (let i = 0; i < ayat.length; i++) {
    const panjang = (ayat[i] ?? "").length + 1;
    if (karakter + panjang > MAKS_KARAKTER && i > mulai) {
      hasil.push({ dari: mulai, sampai: i - 1, karakter });
      mulai = i;
      karakter = 0;
    }
    karakter += panjang;
  }
  if (mulai < ayat.length) hasil.push({ dari: mulai, sampai: ayat.length - 1, karakter });
  return hasil;
}

// Penanda versi suara: dinaikkan setiap suara/TTS berubah supaya URL baru dan
// cache lama di browser (max-age 1 tahun, immutable) tidak bisa menang.
export const VERSI_SUARA = "2";

export function urlSuara(
  versi: Versi,
  kode: string,
  pasal: number,
  potongan: Potongan,
): string {
  const p = new URLSearchParams({
    versi,
    v: VERSI_SUARA,
    kitab: kode.toLowerCase(),
    pasal: String(pasal),
    mulai: String(potongan.dari + 1),
    akhir: String(potongan.sampai + 1),
  });
  return `/api/alkitab/suara?${p.toString()}`;
}

// Daftar audio renungan yang tersedia.
//
// Audio dibuat di luar situs (scripts/audio) untuk 7 hari terakhir dan ditaruh
// sebagai MP3 di Supabase Storage. manifest.json adalah satu-satunya sumber
// kebenaran: kalau slug tidak ada di sana, edisi itu memang belum punya audio.
//
// Dibaca di server supaya tombol pemutar langsung ada di HTML pertama (tanpa
// kedip), dengan cache 10 menit agar tidak memanggil Storage tiap permintaan.

export type EntriAudio = {
  berkas: string;
  durasi: number;
  judul: string;
  tanggal: string;
  // Sidik isi audio (ditulis buat_audio.py). Dipakai sebagai `?v=` di URL
  // pemutar supaya tiap audio punya alamat sendiri di cache CDN.
  hash?: string;
};

export type ManifestAudio = Record<string, EntriAudio>;

const BUCKET = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/audio-renungan`;

const UMUR_CACHE_MS = 10 * 60 * 1000;
let cache: { isi: ManifestAudio; waktu: number } | null = null;

export async function manifestAudio(paksa = false): Promise<ManifestAudio> {
  if (!paksa && cache && Date.now() - cache.waktu < UMUR_CACHE_MS) return cache.isi;
  try {
    const res = await fetch(`${BUCKET}/manifest.json`, {
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return cache?.isi ?? {};
    const isi = (await res.json()) as ManifestAudio;
    cache = { isi, waktu: Date.now() };
    return isi;
  } catch {
    // Storage tidak terjangkau: pakai cache lama bila ada, jangan gagal render.
    return cache?.isi ?? {};
  }
}

export async function audioUntuk(slug: string): Promise<EntriAudio | null> {
  const semua = await manifestAudio();
  if (semua[slug]) return semua[slug];
  // Slug tidak ada di manifest yang ter-cache: bisa saja audio edisi ini baru
  // dibuat (alur pagi menulis manifest setelah halaman sempat dirender).
  // Baca ulang sekali tanpa cache supaya pemutar tidak menunggu 10 menit.
  const segar = await manifestAudio(true);
  return segar[slug] ?? null;
}

export function urlAudio(berkas: string, versi?: string): string {
  // Lewat rute sendiri supaya bisa di-cache CDN + browser (Supabase mengirim
  // no-cache sehingga audio terasa patah-patah saat play/geser).
  //
  // `?v=<hash>`: CDN Vercel pernah menyimpan jawaban 200 PENUH untuk URL audio
  // baru (permintaan pertama tanpa header Range), lalu menyajikan 200 itu
  // untuk permintaan Range berikutnya (206 diharapkan). Safari/iOS menolak
  // memutar audio yang dijawab 200 untuk permintaan Range ("tidak bisa
  // di-play"). Hash isi mengubah URL setiap audio dibuat ulang, sehingga URL
  // yang sempat tercemar jawaban 200 tidak pernah dipakai lagi.
  const q = versi ? `?v=${encodeURIComponent(versi)}` : "";
  return `/api/audio/${encodeURIComponent(berkas)}${q}`;
}

// Penyusun teks laporan grup untuk dibagikan (WhatsApp / salin tempel).
// Fungsi murni — dipakai tombol "Kirim ke WhatsApp" dan "Salin teks".

export type AnggotaBagikan = {
  nama: string;
  peran: string;
  hari_ini: boolean;
  streak: number;
  minggu?: boolean[];
};

const MAKS_NAMA = 30;

function daftarNama(orang: AnggotaBagikan[]): string {
  const nama = orang.map((o) => o.nama);
  if (nama.length <= MAKS_NAMA) return nama.join(", ");
  return `${nama.slice(0, MAKS_NAMA).join(", ")} dan ${nama.length - MAKS_NAMA} lainnya`;
}

/** Teks laporan siap kirim ke WhatsApp (format *tebal* khas WhatsApp). */
export function teksBagikanGrup({
  namaGrup,
  tanggal,
  anggota,
  urlSitus = "https://sate-alpalem.xyz",
}: {
  namaGrup: string;
  tanggal: string;
  anggota: AnggotaBagikan[];
  urlSitus?: string;
}): string {
  const jumlah = anggota.length;
  const sudah = anggota.filter((a) => a.hari_ini);
  const belum = anggota.filter((a) => !a.hari_ini);
  const persen = jumlah > 0 ? Math.round((sudah.length / jumlah) * 100) : 0;

  let juara: AnggotaBagikan | null = null;
  for (const a of anggota) {
    if (!juara || (a.streak ?? 0) > (juara.streak ?? 0)) juara = a;
  }
  const streak = juara?.streak ?? 0;

  const baris: string[] = [];
  baris.push(`*${namaGrup}* — ${tanggal}`);
  baris.push(`📖 Saat teduh hari ini: *${sudah.length}/${jumlah}* sudah baca (${persen}%)`);
  if (juara && streak > 0) {
    baris.push(`🔥 Beruntun terpanjang: *${streak} hari* (${juara.nama})`);
  }
  if (jumlah > 0 && belum.length === 0) {
    baris.push("🎉 Semua anggota sudah baca hari ini!");
  } else {
    if (sudah.length > 0) baris.push(`✅ Sudah baca: ${daftarNama(sudah)}`);
    if (belum.length > 0) baris.push(`⏳ Belum baca: ${daftarNama(belum)}`);
  }
  baris.push("");
  baris.push(`Saat Teduh Abbalove Palem → ${urlSitus}`);
  return baris.join("\n");
}

/** Nama berkas kartu gambar yang aman diunduh. */
export function namaBerkasKartu(namaGrup: string): string {
  const slug = namaGrup
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return `laporan-${slug || "grup"}.png`;
}

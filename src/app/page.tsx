import Link from "next/link";
import { DekorasiNatal } from "@/components/natal/DekorasiNatal";
import { IkonPanah } from "@/components/Ikon";
import { todayJakarta, formatTanggalID } from "@/lib/dates";
import { VALUE_STATEMENT } from "@/lib/constants";
import { dataBeranda } from "@/lib/beranda";
import { semuaTerbit } from "@/lib/publik";
import { kelompokTema } from "@/lib/topik";
import { pembukaIsi } from "@/lib/isi";

// Beranda kini memakai data ter-cache (lib/beranda.ts). Dulu force-dynamic:
// tiap kunjungan menembak Supabase tiga kali, TTFB 1,24 s.
export const revalidate = 300;

const BULAN_PANJANG = [
  "", "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

/** Nama hari dari tanggal "YYYY-MM-DD" — dihitung UTC supaya tidak bergeser. */
function hariDari(tanggal: string) {
  const [y, m, d] = tanggal.split("-").map(Number);
  return HARI[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
}

export default async function HomePage() {
  const today = todayJakarta();
  const [{ hariIni, terbaru, arsip }, topik] = await Promise.all([
    dataBeranda(today),
    semuaTerbit().then((baris) => kelompokTema(baris).slice(0, 6)),
  ]);

  const featured = hariIni ?? terbaru ?? null;
  // Label bulan mengikuti edisi terbaru yang benar-benar terbit, bukan tanggal hari ini
  const acuan = featured?.devotion_date ?? arsip?.[0]?.devotion_date ?? today;
  const bulanIni = `${BULAN_PANJANG[Number(acuan.slice(5, 7))]} ${acuan.slice(0, 4)}`;
  // Beberapa kalimat pertama isi edisi unggulan — pengganti paragraf pengantar tetap.
  const pembuka = featured?.body ? pembukaIsi(featured.body, 3, 420) : "";
  // Jangan ulang edisi unggulan di rail/ledger bila ia sendiri sudah termasuk arsip.
  const lainnya = (arsip ?? []).filter((d) => d.slug !== featured?.slug);
  const sebelumnya = lainnya.slice(0, 3);

  return (
    <div data-edisi-terkini={featured?.devotion_date ?? undefined}>
      {/* ============ HERO "HALAMAN DEPAN" ============
          Desain dipilih Jo 6 Des 2026: masthead dua garis, judul serif rata
          kiri, drop cap, rail tema + edisi sebelumnya. Dekorasi Natal tetap
          lapisan tersendiri; ruang atas sengaja dibiarkan supaya garland dan
          ornamen tidak menimpa teks. */}
      <section className="relative overflow-hidden border-b border-garis-tipis">
        <DekorasiNatal />

        <div className="relative mx-auto max-w-6xl px-4 pb-14 pt-[186px] sm:px-8 sm:pb-16 sm:pt-[196px]">
          {/* Folio koran: nama terbitan + hari & tanggal */}
          <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-tinta-3">
              <span className="font-bold text-plum">Abbalove Palem</span> · Saat Teduh
            </p>
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-tinta-3">
              {hariDari(acuan)}, {formatTanggalID(acuan)}
            </p>
          </div>
          <div className="mt-3 border-t-[3px] border-plum" />
          <div className="mt-[3px] border-t border-garis" />

          {featured ? (
            <div className="mt-10 grid gap-10 sm:grid-cols-[8fr_4fr] sm:gap-12">
              {/* Kolom utama */}
              <div>
                <p className="flex items-center gap-2.5 text-[10.5px] font-semibold uppercase tracking-[0.15em] text-jingga">
                  <span aria-hidden className="h-[2px] w-6 bg-senja" />
                  {hariIni ? "Saat teduh hari ini" : "Saat teduh terbaru"}
                </p>

                <h1 className="judul-editorial mt-4 max-w-[19ch] text-balance text-[36px] text-plum sm:text-[52px] lg:text-[56px]">
                  {/* "&" tidak boleh terpisah dari kata sesudahnya di ujung baris */}
                  {featured.title.replace(/&\s+/g, "&\u00a0")}
                </h1>

                {pembuka && (
                  <p className="drop-cap mt-6 max-w-[54ch] text-[16.5px] leading-[1.74] text-tinta-2 sm:text-[17.5px]">
                    {pembuka}
                  </p>
                )}

                <div className="mt-7 flex flex-wrap items-center gap-6">
                  <Link href={`/saat-teduh/${featured.slug}`} className="btn-editorial">
                    Baca selengkapnya
                    <IkonPanah className="h-3.5 w-3.5" />
                  </Link>
                  <Link href="/arsip" className="tautan-editorial">
                    Telusuri arsip
                  </Link>
                </div>
              </div>

              {/* Rail: tema bulan + edisi sebelumnya */}
              <aside className="border-t border-garis pt-5 sm:border-l sm:border-t-0 sm:pl-8 sm:pt-0">
                <p className="label-kecil text-tinta-3">Tema bulan ini</p>
                <p className="judul-editorial mt-2 text-[30px] text-plum sm:text-[34px]">
                  {featured.theme || "Saat Teduh"}
                </p>
                <p className="mt-1.5 text-[12px] tracking-[0.04em] text-tinta-3">
                  {bulanIni} · edisi harian
                </p>

                <div className="my-5 h-px bg-garis" />

                <p className="label-kecil text-tinta-3">Edisi sebelumnya</p>
                <ul className="edisi-lalu">
                  {sebelumnya.map((d) => (
                    <li key={d.slug}>
                      <span className="tgl">{formatTanggalID(d.devotion_date)}</span>
                      <Link href={`/saat-teduh/${d.slug}`} className="jd">
                        {d.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </aside>
            </div>
          ) : (
            <div className="mt-10 max-w-3xl">
              <h1 className="judul-editorial text-[36px] text-plum sm:text-[52px]">
                Berjalan bersama Tuhan, setiap hari.
              </h1>
              <p className="mt-6 max-w-[54ch] text-[16.5px] leading-[1.74] text-tinta-2 sm:text-[17.5px]">
                Satu saat teduh setiap hari untuk jemaat Abbalove Palem dan pembaca
                di semua tempat. Cari menurut topik atau ayat, kapan saja.
              </p>
              <Link href="/arsip" className="btn-editorial mt-7">
                Telusuri arsip
                <IkonPanah className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}

          <p className="mt-8 text-[12.5px] font-medium tracking-[0.05em] text-ungu-2">
            {VALUE_STATEMENT}
          </p>
        </div>
      </section>

      {/* ============ ARSIP TERBARU — LEDGER BERTANGGAL ============ */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-8 sm:py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="label-kecil text-ungu">Arsip</p>
            <h2 className="judul-editorial mt-2 text-[30px] text-plum sm:text-[34px]">
              Saat teduh terbaru
            </h2>
            <p className="mt-2 text-[15px] text-tinta-2">
              Edisi {bulanIni} dan sebelumnya.
            </p>
          </div>
          <Link href="/arsip" className="btn btn-halus btn-sm radius-3">
            Lihat semua
            <IkonPanah className="h-3.5 w-3.5" />
          </Link>
        </div>

        {lainnya.length > 0 ? (
          <ul className="ledger-arsip mt-8">
            {lainnya.map((d) => (
              <li key={d.slug}>
                <Link href={`/saat-teduh/${d.slug}`}>
                  <span className="tgl">{formatTanggalID(d.devotion_date)}</span>
                  <span className="jd">{d.title}</span>
                  <span className="tema">{d.theme}</span>
                  <span aria-hidden className="panah">
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="kartu mt-8 p-8 text-center text-[15px] text-tinta-2">
            Arsip masih kosong. Saat Teduh yang diterbitkan akan tampil di sini.
          </p>
        )}

        {/* Pintu masuk per topik — jalur cepat ke tema bulanan, sekaligus
            jalur masuk dari mesin pencari (halaman /topik diindeks). */}
        {topik.length > 0 && (
          <div className="mt-12 border-t border-garis-tipis pt-7">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h3 className="judul-editorial text-[20px] text-plum">
                Jelajahi menurut topik
              </h3>
              <Link
                href="/topik"
                className="text-[13.5px] font-semibold text-ungu hover:underline"
              >
                Semua topik
              </Link>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {topik.map((t) => (
                <Link
                  key={t.slug}
                  href={`/topik/${t.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-garis bg-kertas px-3 py-1.5 text-[13px] font-semibold text-ungu-2 transition hover:border-ungu/40 hover:bg-lavender"
                >
                  {t.tema}
                  <span className="text-[11.5px] font-medium text-tinta-3">{t.n}</span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

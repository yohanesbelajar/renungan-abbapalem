import Link from "next/link";
import { DekorasiNatal } from "@/components/natal/DekorasiNatal";
import BerandaTab from "@/components/BerandaTab";
import BarisBacaanPb from "@/components/BarisBacaanPb";
import { IkonPanah } from "@/components/Ikon";
import { todayJakarta, formatTanggalID } from "@/lib/dates";
import { VALUE_STATEMENT } from "@/lib/constants";
import { dataBeranda } from "@/lib/beranda";
import { semuaTerbit } from "@/lib/publik";
import { kelompokTema } from "@/lib/topik";
import { pembukaIsi } from "@/lib/isi";
import type { TabBeranda } from "@/lib/tab-beranda";

// Data beranda tetap di-cache (lib/beranda.ts: unstable_cache 300 dtk), tetapi
// HALAMAN-nya dirender per permintaan karena membaca `?tab=menu`: dengan begitu
// HTML server sudah memuat tab yang benar (Renungan di `/`, Menu di `/?tab=menu`)
// — tab aktif dulu tidak menyala saat beranda dimuat langsung (ISR, 21 Des 2026).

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

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const sp = await searchParams;
  const tabAwal: TabBeranda = sp?.tab === "menu" ? "menu" : "renungan";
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

  const isiRenungan = (
    <div data-edisi-terkini={featured?.devotion_date ?? undefined}>
      {/* ============ HERO "HALAMAN DEPAN" ============
          Desain dipilih Jo 6 Des 2026: masthead dua garis, judul serif rata
          kiri, drop cap, rail tema + edisi sebelumnya. Dekorasi Natal tetap
          lapisan tersendiri; ruang atas sengaja dibiarkan supaya garland dan
          ornamen tidak menimpa teks. */}
      <section className="relative overflow-hidden border-b border-garis-tipis">
        <DekorasiNatal />

        <div className="hero-depan relative mx-auto max-w-6xl px-4 pb-12 pt-[153px] sm:px-8 sm:pb-16 sm:pt-[196px]">
          {/* Folio koran: nama terbitan + hari & tanggal */}
          <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
            <p className="text-[13px] font-semibold uppercase tracking-[0.1em] text-tinta-3">
              <span className="font-bold text-plum">Abbalove Palem</span> · Saat Teduh
            </p>
            <p className="text-[13px] font-semibold uppercase tracking-[0.1em] text-tinta-3">
              {hariDari(acuan)}, {formatTanggalID(acuan)}
            </p>
          </div>
          <div className="mt-3 border-t-[3px] border-plum" />
          <div className="mt-[3px] border-t border-garis" />

          {featured ? (
            /* Rail kanan diberi porsi lebih (1,6 : 1) dan gutter 56 px supaya
               judul tema serta judul edisi sebelumnya tidak berdesakan. */
            <div className="mt-6 grid gap-10 sm:mt-10 sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] sm:gap-14">
              {/* Kolom utama */}
              <div>
                <p className="flex items-center gap-2.5 text-[13px] font-semibold uppercase tracking-[0.1em] text-jingga">
                  <span aria-hidden className="h-[2px] w-6 bg-senja" />
                  {hariIni ? "Saat teduh hari ini" : "Saat teduh terbaru"}
                </p>

                <h1 className="judul-editorial mt-4 max-w-[19ch] text-balance text-[34px] text-plum sm:text-[48px] lg:text-[54px]">
                  {/* "&" tidak boleh terpisah dari kata sesudahnya di ujung baris */}
                  {featured.title.replace(/&\s+/g, "&\u00a0")}
                </h1>

                {/* Baris kecil Bacaan PB 2027 — hanya ada selama 16 Jan – 18 Mei 2027. */}
                <BarisBacaanPb />

                {pembuka && (
                  <p className="drop-cap mt-5 max-w-[54ch] text-[16.5px] leading-[1.74] text-tinta-2 sm:text-[17.5px]">
                    {pembuka}
                  </p>
                )}

                <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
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
              <aside className="border-t border-garis pt-5 sm:border-l sm:border-t-0 sm:pl-10 sm:pt-0">
                <p className="label-kecil text-tinta-3">Tema bulan ini</p>
                <p className="judul-editorial mt-2 text-[30px] text-plum sm:text-[34px]">
                  {featured.theme || "Saat Teduh"}
                </p>
                <p className="mt-2 text-[13px] tracking-[0.04em] text-tinta-3">
                  {bulanIni} · edisi harian
                </p>

                <div className="my-7 h-px bg-garis" />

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

          <p className="mt-10 text-[12.5px] font-medium tracking-[0.05em] text-ungu-2">
            {VALUE_STATEMENT}
          </p>
        </div>
      </section>

      {/* ============ ARSIP TERBARU — LEDGER BERTANGGAL ============ */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-8 sm:py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="label-kecil text-ungu">Arsip</p>
            <h2 className="judul-editorial mt-2 text-[30px] text-plum sm:text-[34px]">
              Saat teduh terbaru
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed text-tinta-2">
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
          <div className="mt-10 border-t border-garis-tipis pt-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h3 className="judul-editorial text-[20px] text-plum">
                Jelajahi menurut topik
              </h3>
              <Link
                href="/topik"
                className="inline-flex min-h-11 items-center text-[13.5px] font-semibold text-ungu-2 hover:underline"
              >
                Semua topik
              </Link>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              {topik.map((t) => (
                <Link key={t.slug} href={`/topik/${t.slug}`} className="pil-topik">
                  {t.tema}
                  <span className="jumlah">{t.n}</span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );

  return <BerandaTab renungan={isiRenungan} tabAwal={tabAwal} />;
}

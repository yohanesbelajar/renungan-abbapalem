"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { muatSesi } from "@/lib/sesi-klien";
import LaporanBacaan from "./LaporanBacaan";
import {
  JADWAL_PB,
  TANGGAL_ABSEN_BUKA,
  TOTAL_HARI,
  cariHari,
  hariIniJakarta,
  hariLebaran,
  hariSekitar,
  keadaanProgram,
  namaBulan,
  persenSelesai,
  tanggalPanjang,
  tanggalPendek,
  tautanPasal,
  type HariBacaan,
} from "@/lib/bacaan-pb";

// Halaman Bacaan PB 2027 — bagian interaktif.
//
// Server component-nya statis (tidak membaca cookie) supaya halaman bisa
// di-cache CDN. Sesi & centang dibaca di browser: Supabase klien + RLS tabel
// pb_absen, pola yang sama dengan tombol "Selesai membaca" di renungan.
//
// "Hari ini" dihitung di browser menurut WIB (Asia/Jakarta) — server tidak
// tahu tanggal saat HTML di-cache. `?tanggal=YYYY-MM-DD` hanya untuk uji
// (melihat keadaan hari lain tanpa menunggu Januari 2027).

type Keadaan = "memuat" | "belum-masuk" | "siap";

function Centang({ aktif }: { aktif: boolean }) {
  return (
    <span
      aria-hidden
      className={`flex h-8 w-8 flex-none items-center justify-center rounded-full border transition ${
        aktif
          ? "border-transparent bg-ungu text-white"
          : "border-garis bg-kertas text-transparent"
      }`}
    >
      <svg
        viewBox="0 0 20 20"
        width="15"
        height="15"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 10.6l3.9 3.9 8.1-8.6" />
      </svg>
    </span>
  );
}

export default function BacaanPb() {
  const router = useRouter();
  // Tanggal hari ini (WIB) baru diketahui di browser; sebelum itu kartu hari
  // ini tidak dirender supaya HTML server dan klien tidak berselisih.
  const [tanggal, setTanggal] = useState<string | null>(null);
  const [keadaan, setKeadaan] = useState<Keadaan>("memuat");
  const [selesai, setSelesai] = useState<Set<string>>(() => new Set());
  const [busy, setBusy] = useState<string | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [pesan, setPesan] = useState<string | null>(null);
  const [daftarTerbuka, setDaftarTerbuka] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      const minta = new URLSearchParams(window.location.search).get("tanggal");
      setTanggal(minta && /^\d{4}-\d{2}-\d{2}$/.test(minta) ? minta : hariIniJakarta());
    }, 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    let batal = false;
    (async () => {
      let masuk = false;
      try {
        masuk = (await muatSesi()).masuk;
      } catch {
        masuk = false;
      }
      if (batal) return;
      if (!masuk) {
        setKeadaan("belum-masuk");
        return;
      }
      const supabase = createClient();
      const { data, error } = await supabase.from("pb_absen").select("tanggal");
      if (batal) return;
      if (error) {
        // Tabel belum dibuat atau jaringan gagal — jadwal tetap terbaca,
        // centang tidak ditampilkan sebagai "sudah".
        setGalat("Tanda bacaan belum bisa dimuat. Muat ulang halaman sebentar lagi.");
      } else {
        setSelesai(new Set((data ?? []).map((r) => r.tanggal as string)));
      }
      setKeadaan("siap");
    })();
    return () => {
      batal = true;
    };
  }, []);

  const alih = useCallback(
    async (tgl: string) => {
      if (keadaan === "belum-masuk") {
        router.push("/masuk?next=/bacaan-pb");
        return;
      }
      if (keadaan !== "siap" || busy) return;
      setBusy(tgl);
      setGalat(null);
      setPesan(null);
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setBusy(null);
        router.push("/masuk?next=/bacaan-pb");
        return;
      }
      const baru = new Set(selesai);
      if (selesai.has(tgl)) {
        const { error } = await supabase
          .from("pb_absen")
          .delete()
          .eq("user_id", user.id)
          .eq("tanggal", tgl);
        if (error) {
          setGalat("Gagal membatalkan tanda. Coba lagi.");
        } else {
          baru.delete(tgl);
          setSelesai(baru);
          setPesan(null);
        }
      } else {
        const { error } = await supabase
          .from("pb_absen")
          .insert({ user_id: user.id, tanggal: tgl });
        // 23505 = sudah tercatat (tekan dua kali) — anggap berhasil.
        if (error && error.code !== "23505") {
          setGalat("Gagal menyimpan tanda. Coba lagi.");
        } else {
          baru.add(tgl);
          setSelesai(baru);
          setPesan(
            `✓ Tersimpan · progres ${baru.size}/123 (${persenSelesai(baru.size)}%)`
          );
        }
      }
      setBusy(null);
    },
    [busy, keadaan, router, selesai]
  );

  const hariIni = tanggal ? cariHari(tanggal) : null;
  const status = tanggal ? keadaanProgram(tanggal) : null;
  // Absen dibuka 1 Jan 2027: pada 1–15 Jan belum ada hari jadwal, jadi yang
  // ditampilkan tetap bacaan hari pertama (16 Jan) dan tombolnya mencentang
  // tanggal itu. Sebelum 1 Jan keterangan batas mulai tetap tampil.
  const absenTerbuka = tanggal !== null && tanggal >= TANGGAL_ABSEN_BUKA;
  const sekitar = status === "jalan" && hariIni ? hariSekitar(hariIni) : null;
  const jumlahSelesai = selesai.size;
  const persen = persenSelesai(jumlahSelesai);

  const kelompok = useMemo(() => {
    const peta = new Map<string, HariBacaan[]>();
    for (const h of JADWAL_PB) {
      const k = h.tanggal.slice(0, 7);
      const isi = peta.get(k);
      if (isi) isi.push(h);
      else peta.set(k, [h]);
    }
    return [...peta.entries()];
  }, []);

  function barisHari(h: HariBacaan, redup = false) {
    const sudah = selesai.has(h.tanggal);
    return (
      <li key={h.tanggal} className={`flex items-start gap-1 ${redup ? "opacity-60" : ""}`}>
        <button
          type="button"
          onClick={() => alih(h.tanggal)}
          disabled={busy === h.tanggal}
          aria-pressed={sudah}
          aria-label={`${sudah ? "Batalkan tanda" : "Tandai"} bacaan ${h.bacaan}, ${tanggalPanjang(h.tanggal)}`}
          className="flex h-11 w-11 flex-none items-center justify-center rounded-full focus-visible:outline-3 focus-visible:outline-senja-muda"
        >
          <Centang aktif={sudah} />
        </button>
        <div className="min-w-0 flex-1 pt-1.5">
          <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-tinta-3">
            Hari {h.hari} · {h.hariNama}, {tanggalPendek(h.tanggal)}
          </p>
          <p className="mt-0.5 text-[15px] font-semibold leading-snug text-plum">{h.bacaan}</p>
          <p className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-[13px] text-ungu-2">
            {h.kitab.flatMap((k) =>
              k.pasal.map((p) => (
                <Link
                  key={`${k.kode}-${p}`}
                  href={tautanPasal(k.kode, p)}
                  className="tautan-sentuh underline-offset-2 hover:underline"
                >
                  {k.nama} {p}
                </Link>
              ))
            )}
          </p>
          {hariLebaran(h) && (
            <p className="mt-1 text-[12px] text-tinta-3">Pekan Lebaran · 1 pasal</p>
          )}
        </div>
      </li>
    );
  }

  const kartu = (() => {
    if (!tanggal || !status) return null;
    if (status === "jalan" && !hariIni) return null;
    const sebelum = status === "sebelum";
    const rampung = status === "selesai";
    // Sebelum program: yang ditampilkan adalah bacaan hari pertama.
    const hariTampil = sebelum ? JADWAL_PB[0] : hariIni;
    const sudah = hariTampil ? selesai.has(hariTampil.tanggal) : false;
    return (
      <section className="kartu kartu-naik mt-6 p-5 sm:p-7" aria-labelledby="pb-kartu-judul">
        <p className="label-kecil text-ungu">
          {sebelum ? "Program dimulai" : rampung ? "Program selesai" : "Bacaan hari ini"}
        </p>
        {sebelum ? (
          <h2
            id="pb-kartu-judul"
            className="judul-editorial mt-2 text-[24px] text-plum sm:text-[30px]"
          >
            Program mulai Sabtu, 16 Januari 2027
          </h2>
        ) : rampung ? (
          <h2
            id="pb-kartu-judul"
            className="judul-editorial mt-2 text-[24px] text-plum sm:text-[30px]"
          >
            Program selesai
          </h2>
        ) : null}

        {rampung ? (
          <p className="mt-3 text-[15px] leading-relaxed text-tinta-2">
            Terima kasih sudah membaca bersama sampai hari terakhir. Anda mencentang{" "}
            <strong className="font-semibold text-tinta">{jumlahSelesai} dari 123 hari</strong>{" "}
            ({persen}%).
          </p>
        ) : hariTampil ? (
          <>
            <p className="mt-3 text-[12.5px] font-semibold uppercase tracking-[0.08em] text-tinta-3">
              {hariTampil.hariNama}, {tanggalPanjang(hariTampil.tanggal)} · Hari ke-
              {hariTampil.hari}
            </p>
            <p
              className={`judul-editorial mt-1 text-[30px] text-plum sm:text-[38px] ${
                sebelum ? "opacity-90" : ""
              }`}
            >
              {hariTampil.bacaan}
            </p>
            <p className="mt-1 text-[14px] text-tinta-2">
              {hariTampil.pasal} pasal · {hariTampil.ayat} ayat
              {hariLebaran(hariTampil) ? " · pekan Lebaran" : ""}
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              {hariTampil.kitab.flatMap((k) =>
                k.pasal.map((p) => (
                  <Link
                    key={`${k.kode}-${p}`}
                    href={tautanPasal(k.kode, p)}
                    className="pil-topik"
                  >
                    {k.nama} {p}
                  </Link>
                ))
              )}
            </div>

            <div className="mt-5">
              {sebelum && !absenTerbuka ? (
                /* Sebelum 1 Jan 2027: tombol mati dulu terasa "rusak". Keterangan
                   batas mulai ditampilkan sendiri, tanpa tombol yang tak bisa
                   diklik. */
                <p className="rounded-xl border border-garis bg-krem-2 px-4 py-3 text-center text-[13.5px] text-tinta-2">
                  Absen aktif mulai 1 Januari 2027.
                </p>
              ) : !hariTampil ? null : (
                <>
                  <button
                    type="button"
                    onClick={() => alih(hariTampil.tanggal)}
                    disabled={busy === hariTampil.tanggal || keadaan === "memuat"}
                    aria-pressed={sudah}
                    className={`btn w-full ${sudah ? "btn-utama" : "btn-sekunder"} ${
                      busy === hariTampil.tanggal ? "opacity-70" : ""
                    }`}
                  >
                    {sudah && (
                      <svg
                        viewBox="0 0 20 20"
                        width="15"
                        height="15"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden
                      >
                        <path d="M4 10.6l3.9 3.9 8.1-8.6" />
                      </svg>
                    )}
                    {sudah ? "Sudah dibaca hari ini" : "Saya sudah baca hari ini"}
                  </button>
                  {keadaan === "belum-masuk" && (
                    <p className="mt-2 text-center text-[13px] text-tinta-3">
                      Masuk akun untuk mencatat bacaan Anda.
                    </p>
                  )}
                  {pesan && (
                    <p className="mt-2 text-center text-[13px] font-semibold text-ungu-2">
                      {pesan}
                    </p>
                  )}
                </>
              )}
            </div>
          </>
        ) : null}
      </section>
    );
  })();

  return (
    <div
      data-halaman="bacaan-pb"
      className="mx-auto max-w-3xl px-4 pb-16 pt-6 sm:px-8 sm:pt-10"
    >
      <h1 className="judul-editorial text-[34px] text-plum sm:text-[44px]">Bacaan PB 2027</h1>
      <p className="mt-2 text-[16px] leading-[1.78] text-tinta-2">
        Membaca seluruh Perjanjian Baru dalam 123 hari, 16 Januari – 18 Mei 2027.
      </p>

      {/* Progres — dihitung dari centang milik sendiri */}
      <div className="mt-5">
        <p className="text-[13.5px] font-semibold text-tinta">
          {status === "jalan" && hariIni ? `Hari ke-${hariIni.hari} dari 123 · ` : ""}
          Selesai {jumlahSelesai}/123 ({persen}%)
        </p>
        <div
          className="mt-2 h-2 w-full overflow-hidden rounded-full bg-lavender"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={TOTAL_HARI}
          aria-valuenow={jumlahSelesai}
          aria-label="Progres membaca"
        >
          <div
            className="h-full rounded-full bg-ungu transition-[width] duration-300"
            style={{ width: `${persen}%` }}
          />
        </div>
      </div>

      {galat && (
        <p role="alert" className="mt-4 rounded-xl border border-garis bg-kertas px-4 py-3 text-[13.5px] text-tinta-2">
          {galat}
        </p>
      )}

      {/* Wadah kartu selalu ada dengan tinggi minimum setinggi kartu (S3,
          audit 22 Des 2026): kartu hari ini baru dirender setelah tanggal
          (WIB) diketahui di browser, dan tanpa ruang cadangan seluruh
          halaman di bawahnya melompat ±397 px (CLS 0,187). */}
      <div className="pb-kartu-wadah">
        {kartu ?? <div aria-hidden className="pb-kartu-mati" />}
      </div>

      {/* Laporan bacaan pribadi (rancangan 8.1): hanya selama program berjalan
          atau setelah selesai; sebelum 16 Januari tidak ditampilkan. Yang belum
          masuk melihat ajakan masuk yang sederhana. */}
      {tanggal && status === "jalan" && keadaan === "belum-masuk" && (
        <p className="mt-6 text-[13.5px] leading-relaxed text-tinta-2">
          <Link
            href="/masuk?next=/bacaan-pb"
            className="tautan-sentuh font-semibold text-ungu-2 underline-offset-2 hover:underline"
          >
            Masuk akun
          </Link>{" "}
          untuk melihat laporan bacaan Anda.
        </p>
      )}
      {tanggal &&
        (status === "jalan" || status === "selesai") &&
        keadaan === "siap" && <LaporanBacaan tanggal={tanggal} selesai={selesai} />}

      {/* Tiga hari sebelum & sesudah */}
      {sekitar && hariIni && (
        <section className="mt-8" aria-labelledby="pb-sekitar-judul">
          <h2 id="pb-sekitar-judul" className="judul-editorial text-[22px] text-plum">
            Hari-hari terdekat
          </h2>
          <ul className="mt-2 divide-y divide-garis-tipis">
            {sekitar.sebelum.map((h) => barisHari(h, true))}
            {sekitar.sesudah.map((h) => barisHari(h))}
          </ul>
        </section>
      )}

      {/* Daftar lengkap 123 hari — dilipat */}
      <section className="mt-10" aria-labelledby="pb-semua-judul">
        <div className="border-t border-garis pt-6">
          <h2 id="pb-semua-judul" className="judul-editorial text-[24px] text-plum">
            Semua 123 hari
          </h2>
          <p className="mt-1.5 text-[14.5px] leading-[1.75] text-tinta-2">
            Jadwal lengkap per bulan. Semua hari bisa dicentang, maju maupun mundur.
          </p>

          {!daftarTerbuka ? (
            <button
              type="button"
              onClick={() => setDaftarTerbuka(true)}
              aria-expanded="false"
              aria-controls="pb-daftar-lengkap"
              className="btn btn-sekunder mt-4 w-full sm:w-auto"
            >
              Buka daftar lengkap
            </button>
          ) : (
            <div id="pb-daftar-lengkap" className="mt-5">
              {kelompok.map(([ym, isi]) => (
                <div key={ym} className="mb-6 last:mb-0">
                  <h3 className="label-kecil text-tinta-3">
                    {namaBulan(ym)} <span className="font-medium normal-case tracking-normal">· {isi.length} hari</span>
                  </h3>
                  <ul className="mt-1 divide-y divide-garis-tipis">
                    {isi.map((h) => barisHari(h))}
                  </ul>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setDaftarTerbuka(false)}
                aria-expanded="true"
                aria-controls="pb-daftar-lengkap"
                className="btn btn-halus btn-sm"
              >
                Tutup daftar
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

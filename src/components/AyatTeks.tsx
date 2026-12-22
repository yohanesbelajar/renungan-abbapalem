"use client";

// Teks ayat yang bisa diklik: setiap rujukan (mis. "Yesaya 6:1-8") menjadi
// tombol yang membuka pop-up berisi teks ayat, meniru aplikasi Alkitab
// (panel gelap, kepala ungu, ayat berpenomoran, sorotan merah muda).
// Teks Alkitab diambil dari berkas JSON statis /alkitab/<kode>.json (TB © LAI 1974).

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LAI_CREDIT } from "@/lib/constants";
import { buatPotongan, urlSuara } from "@/lib/alkitab";
import {
  RE_RUJUKAN,
  bacaRujukan,
  kumpulAyat,
  muatKitab,
  parseRujukan,
  tampilkanRujukan,
  type AyatTerpilih,
  type Kitab,
  type Rujukan,
} from "@/lib/ayat";

// ---- Gaya inline hasil parse PDF: **{#hex}teks** (tebal), ~~{#hex}teks~~ (miring) ----
// Setiap potongan teks biasa diteruskan ke pasangRujukan() supaya rujukan ayat
// di dalam maupun di luar tebal/miring tetap bisa diklik.

function pasangRujukan(teks: string, kunci: string): React.ReactNode[] {
  if (!/[A-Za-z]/.test(teks)) return [teks];
  const re = RE_RUJUKAN;
  re.lastIndex = 0;
  const keluar: React.ReactNode[] = [];
  let terakhir = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(teks)) !== null) {
    const r = bacaRujukan(m);
    if (!r) continue;
    if (m.index > terakhir) keluar.push(teks.slice(terakhir, m.index));
    keluar.push(
      <PemicuAyat key={`${kunci}v${m.index}`} rujukan={r}>
        {r.tampil}
      </PemicuAyat>,
    );
    terakhir = re.lastIndex;
  }
  if (keluar.length === 0) return [teks];
  if (terakhir < teks.length) keluar.push(teks.slice(terakhir));
  return keluar;
}

function italik(teks: string, kunci: string): React.ReactNode[] {
  const keluar: React.ReactNode[] = [];
  const re = /~~(?:\{(#[0-9a-fA-F]{6})\})?([\s\S]*?)~~/g;
  let terakhir = 0;
  let m;
  while ((m = re.exec(teks))) {
    if (m.index > terakhir)
      keluar.push(...pasangRujukan(teks.slice(terakhir, m.index), `${kunci}s${m.index}`));
    keluar.push(
      <em key={`${kunci}-i${m.index}`} style={m[1] ? { color: m[1] } : undefined}>
        {pasangRujukan(m[2], `${kunci}e${m.index}`)}
      </em>,
    );
    terakhir = re.lastIndex;
  }
  if (terakhir < teks.length)
    keluar.push(...pasangRujukan(teks.slice(terakhir), `${kunci}t`));
  return keluar;
}

function gayaTeks(teks: string, kunci = "b"): React.ReactNode[] {
  const keluar: React.ReactNode[] = [];
  const re = /\*\*(?:\{(#[0-9a-fA-F]{6})\})?([\s\S]*?)\*\*/g;
  let terakhir = 0;
  let m;
  while ((m = re.exec(teks))) {
    if (m.index > terakhir)
      keluar.push(...italik(teks.slice(terakhir, m.index), `${kunci}p${m.index}`));
    keluar.push(
      <strong key={`${kunci}b${m.index}`} style={m[1] ? { color: m[1] } : undefined}>
        {italik(m[2], `${kunci}i${m.index}`)}
      </strong>,
    );
    terakhir = re.lastIndex;
  }
  if (terakhir < teks.length) keluar.push(...italik(teks.slice(terakhir), `${kunci}t`));
  return keluar;
}

// ---- Ikon ----

function Ikon({ d, ...p }: { d: string } & React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...p}
    >
      <path d={d} />
    </svg>
  );
}

// ---- Pop-up ayat ----

export function PopupAyat({
  rujukan,
  cadangan,
  ukuranHuruf,
  tutup,
}: {
  rujukan: Rujukan | null;
  cadangan?: { rujukan: string; teks: string };
  /** Ukuran huruf teks ayat; diisi ukuran isi saat teduh supaya keduanya sama. */
  ukuranHuruf?: string;
  tutup: () => void;
}) {
  const [ayat, setAyat] = useState<AyatTerpilih[] | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [tersalin, setTersalin] = useState(false);
  const [adaLanjutan, setAdaLanjutan] = useState(false);
  const [kitab, setKitab] = useState<Kitab | null>(null);
  // Suara ayat: diputar lewat pemutar kecil di kepala pop-up.
  const suaraRef = useRef<HTMLAudioElement>(null);
  const [memutar, setMemutar] = useState(false);
  const [suaraGalat, setSuaraGalat] = useState(false);
  // Pasal yang sedang ditampilkan. null = tampilkan rujukan saja (perilaku lama).
  const [pasalPenuh, setPasalPenuh] = useState<number | null>(null);
  const judul = rujukan ? tampilkanRujukan(rujukan) : (cadangan?.rujukan ?? "Ayat");
  const teksCadangan = !rujukan && cadangan?.teks ? cadangan.teks : null;
  const refPanel = useRef<HTMLDivElement>(null);
  const refIsi = useRef<HTMLDivElement>(null);

  // Tanda "masih ada ayat di bawah": muncul hanya bila isi benar-benar terpotong
  useEffect(() => {
    const el = refIsi.current;
    if (!el) return;
    const periksa = () =>
      setAdaLanjutan(el.scrollHeight - el.scrollTop - el.clientHeight > 8);
    periksa();
    el.addEventListener("scroll", periksa, { passive: true });
    const ro = new ResizeObserver(periksa);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", periksa);
      ro.disconnect();
    };
  }, [ayat, teksCadangan]);

  useEffect(() => {
    let batal = false;
    if (!rujukan) return;
    muatKitab(rujukan.kode)
      .then((k) => {
        if (batal) return;
        setKitab(k);
        const hasil = kumpulAyat(k, rujukan);
        if (hasil.length === 0) throw new Error("ayat tidak ditemukan");
        setAyat(hasil);
      })
      .catch((e: unknown) => {
        if (!batal) setGalat(e instanceof Error ? e.message : "gagal memuat");
      });
    return () => {
      batal = true;
    };
  }, [rujukan]);

  // Ayat yang ditampilkan: pasal penuh (bila dipilih) atau rujukan aslinya.
  const tampil: AyatTerpilih[] | null = pasalPenuh && kitab
    ? (kitab.pasal[pasalPenuh - 1] ?? []).map((teks, i) => ({
        pasal: pasalPenuh,
        ayat: i + 1,
        teks,
      }))
    : ayat;

  const jumlahPasal = kitab?.pasal.length ?? 0;
  const ayatSorot =
    rujukan && pasalPenuh !== null && pasalPenuh === rujukan.awal.pasal
      ? { dari: rujukan.awal.ayat ?? 1, sampai: rujukan.akhir?.pasal === rujukan.awal.pasal ? (rujukan.akhir.ayat ?? 999) : 999 }
      : null;

  // Pindah pasal: gulir kembali ke atas supaya ayat 1 terlihat.
  useEffect(() => {
    if (pasalPenuh !== null && refIsi.current) refIsi.current.scrollTop = 0;
  }, [pasalPenuh]);

  useEffect(() => {
    const sebelumnya = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") tutup();
    };
    window.addEventListener("keydown", onKey);
    refPanel.current?.focus();
    return () => {
      document.body.style.overflow = sebelumnya;
      window.removeEventListener("keydown", onKey);
    };
  }, [tutup]);

  const salin = async () => {
    const isi = tampil
      ? tampil
          .map(
            (a, i) =>
              (i === 0 || tampil[i - 1].pasal !== a.pasal ? `${a.pasal}:` : "") +
              `${a.ayat} ${a.teks}`,
          )
          .join(" ")
      : (teksCadangan ?? "");
    if (!isi) return;
    const teks = `${judul}\n\n"${isi}"\n\n${LAI_CREDIT}`;
    try {
      await navigator.clipboard.writeText(teks);
      setTersalin(true);
      window.setTimeout(() => setTersalin(false), 1600);
    } catch {
      setTersalin(false);
    }
  };

  // URL suara untuk ayat yang sedang tampil (satu permintaan TTS = satu
  // rujukan; pasal penuh dipecah bertahap supaya tidak melewati batas fungsi).
  const suaraUrl = useMemo(() => {
    if (!rujukan) return null;
    if (pasalPenuh === null) {
      // Rujukan biasa: seluruh ayat rujukan dalam satu permintaan TTS.
      // `ayat` berisi hasil kumpulAyat (urut), jadi pakai ayat pertama & terakhir.
      if (!ayat || ayat.length === 0) return null;
      return urlSuara("tb", rujukan.kode, rujukan.awal.pasal, {
        dari: ayat[0].ayat - 1,
        sampai: ayat[ayat.length - 1].ayat - 1,
        karakter: 0,
      });
    }
    // Pasal penuh: satu potongan TTS (≤1200 karakter) yang memuat ayat rujukan.
    const pasalAyat = kitab?.pasal[pasalPenuh - 1] ?? [];
    const potongan = buatPotongan(pasalAyat);
    const awalAyat = pasalPenuh === rujukan.awal.pasal ? (rujukan.awal.ayat ?? 1) - 1 : 0;
    const p = potongan.find((x) => awalAyat >= x.dari && awalAyat <= x.sampai) ?? potongan[0];
    if (!p) return null;
    return urlSuara("tb", rujukan.kode, pasalPenuh, p);
  }, [rujukan, pasalPenuh, kitab, ayat]);

  // Berhenti memutar saat pop-up ditutup / ayat diganti.
  useEffect(() => {
    setMemutar(false);
    setSuaraGalat(false);
    suaraRef.current?.pause();
  }, [suaraUrl, tutup]);

  const alihSuara = () => {
    const a = suaraRef.current;
    if (!a || !suaraUrl) return;
    if (a.paused) {
      setSuaraGalat(false);
      a.play().catch(() => setSuaraGalat(true));
    } else {
      a.pause();
    }
  };

  const memuat = rujukan !== null && ayat === null && !galat;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2b2130]/45 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) tutup();
      }}
    >
      <div
        ref={refPanel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={judul}
        className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-garis bg-kertas shadow-[0_24px_70px_-20px_rgba(74,35,82,0.45)] outline-none"
      >
        {/* Kepala terang: judul plum, salin + tutup kanan */}
        <div className="flex items-center justify-between gap-3 border-b border-garis bg-ungu-lembut px-5 py-3.5">
          <span className="truncate text-[16px] font-semibold text-plum">
            {judul}
          </span>
          <div className="flex shrink-0 items-center gap-1">
            {suaraUrl && (
              <>
                <audio
                  ref={suaraRef}
                  src={suaraUrl}
                  preload="none"
                  onPlay={() => setMemutar(true)}
                  onPause={() => setMemutar(false)}
                  onEnded={() => setMemutar(false)}
                  onError={() => {
                    setSuaraGalat(true);
                    setMemutar(false);
                  }}
                />
                <button
                  type="button"
                  onClick={alihSuara}
                  aria-label={memutar ? "Jeda suara ayat" : "Dengarkan ayat"}
                  title={suaraGalat ? "Suara gagal dimuat" : undefined}
                  className={`rounded-full p-2 transition hover:bg-white/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ungu ${
                    suaraGalat ? "text-tinta-3" : "text-plum/70 hover:text-plum"
                  }`}
                >
                  {memutar ? (
                    <Ikon d="M8 5v14M16 5v14" className="h-5 w-5" />
                  ) : (
                    <Ikon d="M5 4.5v15c0 .6.65.97 1.17.66l12.5-7.5a.77.77 0 0 0 0-1.32L6.17 3.84A.77.77 0 0 0 5 4.5Z" className="h-5 w-5" />
                  )}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={salin}
              aria-label="Salin ayat"
              className="rounded-full p-2 text-plum/70 transition hover:bg-white/70 hover:text-plum focus-visible:outline focus-visible:outline-2 focus-visible:outline-ungu"
            >
              {tersalin ? (
                <Ikon d="M20 6 9 17l-5-5" className="h-5 w-5" />
              ) : (
                <Ikon
                  d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M16 6l-4-4-4 4M12 2v14"
                  className="h-5 w-5"
                />
              )}
            </button>
            <button
              type="button"
              onClick={tutup}
              aria-label="Tutup"
              className="rounded-full p-2 text-plum/70 transition hover:bg-white/70 hover:text-plum focus-visible:outline focus-visible:outline-2 focus-visible:outline-ungu"
            >
              <Ikon d="M18 6 6 18M6 6l12 12" className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Isi ayat — panel terang, tinta plum */}
        <div
          ref={refIsi}
          data-ukuran-ayat={ukuranHuruf ?? "16px"}
          style={ukuranHuruf ? { fontSize: ukuranHuruf } : undefined}
          className={`ayat-isi min-h-0 flex-1 overflow-y-auto overscroll-contain bg-kertas px-5 pb-8 pt-4 text-[16px] leading-[1.8] text-tinta ${
            adaLanjutan
              ? "[mask-image:linear-gradient(to_bottom,#000_90%,transparent_100%)]"
              : ""
          }`}
        >
          {memuat && (
            <p className="flex items-center gap-3 py-6 text-tinta-2">
              <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-ungu/25 border-t-ungu" />
              Memuat ayat…
            </p>
          )}
          {galat && !teksCadangan && (
            <p className="py-6 text-tinta-2">Ayat tidak dapat dimuat: {galat}</p>
          )}
          {teksCadangan && (
            <p>
              <span className="rounded bg-ungu-lembut px-1 py-0.5">{teksCadangan}</span>
            </p>
          )}
          {tampil && (
            <p>
              {tampil.map((a, i) => {
                const awalPasal = i === 0 || tampil[i - 1].pasal !== a.pasal;
                const nomor = (awalPasal ? `${a.pasal}:` : "") + `${a.ayat}`;
                const sorot =
                  ayatSorot !== null && a.ayat >= ayatSorot.dari && a.ayat <= ayatSorot.sampai;
                return (
                  <span key={`${a.pasal}:${a.ayat}`}>
                    {i > 0 && " "}
                    <span
                      className={
                        sorot ? "rounded bg-ungu-lembut px-1 py-0.5" : undefined
                      }
                    >
                      <sup className="mr-0.5 text-[0.7em] font-semibold text-ungu">
                        {nomor}
                      </sup>
                      {a.teks}
                    </span>
                  </span>
                );
              })}
            </p>
          )}

          {/* Pindah pasal — hanya bila kitab sudah dimuat */}
          {kitab && pasalPenuh !== null && (
            <div className="mt-5 flex items-center justify-between gap-2 border-t border-garis pt-3">
              <button
                type="button"
                onClick={() => setPasalPenuh((p) => Math.max(1, (p ?? 1) - 1))}
                disabled={pasalPenuh <= 1}
                className="min-h-11 rounded-full px-3 text-[13px] font-medium text-tinta-2 transition enabled:hover:bg-lavender enabled:hover:text-plum disabled:opacity-40"
              >
                ← Pasal {pasalPenuh - 1}
              </button>
              <span className="text-[12px] text-tinta-3">
                {pasalPenuh} / {jumlahPasal}
              </span>
              <button
                type="button"
                onClick={() =>
                  setPasalPenuh((p) => Math.min(jumlahPasal, (p ?? 1) + 1))
                }
                disabled={pasalPenuh >= jumlahPasal}
                className="min-h-11 rounded-full px-3 text-[13px] font-medium text-tinta-2 transition enabled:hover:bg-lavender enabled:hover:text-plum disabled:opacity-40"
              >
                Pasal {pasalPenuh + 1} →
              </button>
            </div>
          )}
        </div>

        {/* Kaki tetap: kredit LAI selalu terlihat walau isi digulir */}
        <div className="flex items-center justify-between gap-3 border-t border-garis bg-krem-2 px-5 py-2.5">
          <span className="text-[11px] text-tinta-3">{LAI_CREDIT}</span>
          <div className="flex shrink-0 items-center gap-3">
            {rujukan && kitab && (
              <button
                type="button"
                onClick={() =>
                  setPasalPenuh((p) => (p === null ? rujukan.awal.pasal : null))
                }
                className="rounded-full px-2 py-1 text-[11px] font-semibold text-ungu transition hover:bg-white/70"
              >
                {pasalPenuh === null
                  ? `Baca pasal ${rujukan.awal.pasal} penuh`
                  : "Kembali ke ayat"}
              </button>
            )}
            {adaLanjutan ? (
              <span aria-hidden className="text-[11px] font-medium text-ungu">
                ↓ Gulir
              </span>
            ) : (
              <span className="hidden text-[11px] text-tinta-3 [@media(hover:hover)]:inline">
                Esc untuk menutup
              </span>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

// ---- Pemicu: rujukan yang bisa diklik ----

const GAYA_PEMICU =
  "m-0 cursor-pointer border-0 bg-transparent p-0 text-inherit underline decoration-dotted underline-offset-2 transition hover:decoration-solid";

function PemicuAyat({
  rujukan,
  children,
  className,
}: {
  rujukan: Rujukan;
  children: React.ReactNode;
  className?: string;
}) {
  const [buka, setBuka] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setBuka(true)}
        className={`${GAYA_PEMICU} ${className ?? "hover:text-[#9B3F76]"}`}
      >
        {children}
      </button>
      {buka && <PopupAyat rujukan={rujukan} tutup={() => setBuka(false)} />}
    </>
  );
}

/** Rujukan yang tampil sebagai tombol; bila teks kitab tak ada, pakai cadangan. */
export function TombolRujukan({
  rujukan,
  teksCadangan,
  className,
}: {
  rujukan: string;
  teksCadangan?: string;
  className?: string;
}) {
  const [buka, setBuka] = useState(false);
  const parsed = parseRujukan(rujukan);
  return (
    <>
      <button
        type="button"
        onClick={() => setBuka(true)}
        className={`${GAYA_PEMICU} ${className ?? "hover:text-[#9B3F76]"}`}
      >
        {rujukan}
      </button>
      {buka && (
        <PopupAyat
          rujukan={parsed}
          cadangan={parsed ? undefined : { rujukan, teks: teksCadangan ?? "" }}
          tutup={() => setBuka(false)}
        />
      )}
    </>
  );
}

/** Paragraf berisi teks bergaya inline + rujukan ayat yang bisa diklik. */
export function TeksAyat({
  teks,
  kunci,
  className,
}: {
  teks: string;
  kunci: string;
  className?: string;
}) {
  return <p className={className}>{gayaTeks(teks, kunci)}</p>;
}

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  buatPotongan,
  folderTeks,
  KREDIT,
  NAMA_VERSI,
  urlSuara,
  type DaftarKitab,
  type Kitab,
  type Versi,
} from "@/lib/alkitab";

const PL = 39; // kitab 1–39 = Perjanjian Lama

function kelasTombol(aktif: boolean) {
  return `inline-flex min-h-11 min-w-11 items-center justify-center ${
    aktif
      ? "rounded-full bg-plum px-4 text-[13px] font-semibold text-white"
      : "rounded-full border border-garis px-4 text-[13px] font-semibold text-tinta-2"
  }`;
}

// Kerangka halaman Alkitab sebelum data siap: tingginya dibuat sama dengan
// tampilan akhir supaya kaki halaman tidak melompat saat halaman dibuka (CLS).
// Dipakai sebagai fallback Suspense di src/app/alkitab/page.tsx.
export function KerangkaAlkitab() {
  return (
    <div className="mx-auto max-w-3xl px-4 pb-40 pt-6 sm:py-10 sm:pb-32">
      <p className="label-kecil text-ungu">Alkitab</p>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <h1 className="judul-rapat text-[26px] text-plum sm:text-[34px]">Baca Alkitab</h1>
        <div className="flex items-center gap-1 rounded-full bg-krem-2 p-1">
          <button className={kelasTombol(true)} type="button">
            TB
          </button>
          <button className={kelasTombol(false)} type="button">
            BIMK
          </button>
        </div>
      </div>
      <p className="mt-1 text-[13px] text-tinta-3">Memuat Alkitab…</p>
      <div aria-hidden className="mt-6 space-y-6">
        {[PL, 27].map((jumlah, gi) => (
          <section key={gi}>
            <h2 className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-tinta-3">
              {gi === 0 ? "Perjanjian Lama" : "Perjanjian Baru"}
            </h2>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {Array.from({ length: jumlah }, (_, i) => (
                <div key={i} className="kartu min-h-11" />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

export default function Alkitab() {
  const params = useSearchParams();
  const versiAwal = (params.get("versi") === "bimk" ? "bimk" : "tb") as Versi;
  const kodeAwal = params.get("kitab") ?? "";
  const pasalAwal = Number(params.get("pasal") ?? 0);

  const [versi, setVersi] = useState<Versi>(versiAwal);
  const [daftar, setDaftar] = useState<DaftarKitab[]>([]);
  const [kode, setKode] = useState<string>(kodeAwal);
  const [pasal, setPasal] = useState<number>(pasalAwal);
  const [kitab, setKitab] = useState<Kitab | null>(null);
  const [memuat, setMemuat] = useState(false);

  // pemutar
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [potonganAktif, setPotonganAktif] = useState(-1);
  const [memutar, setMemutar] = useState(false);
  const [waktu, setWaktu] = useState(0);
  const [durasi, setDurasi] = useState(0);
  const [laju, setLaju] = useState(1);
  const sorotRef = useRef<number | null>(null);

  // daftar kitab
  useEffect(() => {
    let batal = false;
    fetch("/alkitab/daftar.json")
      .then((r) => r.json())
      .then((d: DaftarKitab[]) => {
        if (!batal) setDaftar(d);
      })
      .catch(() => {});
    return () => {
      batal = true;
    };
  }, []);

  // teks kitab
  useEffect(() => {
    if (!kode) return;
    let batal = false;
    setMemuat(true);
    fetch(`${folderTeks(versi)}/${kode.toLowerCase()}.json`)
      .then((r) => r.json())
      .then((d: Kitab) => {
        if (batal) return;
        setKitab(d);
        setMemuat(false);
      })
      .catch(() => {
        if (!batal) setMemuat(false);
      });
    return () => {
      batal = true;
    };
  }, [kode, versi]);

  // URL ikut berubah supaya bisa dibagikan / dibuka lagi
  useEffect(() => {
    if (!kode) return;
    const q = new URLSearchParams({ versi });
    q.set("kitab", kode);
    if (pasal) q.set("pasal", String(pasal));
    window.history.replaceState(null, "", `/alkitab?${q.toString()}`);
  }, [versi, kode, pasal]);

  const ayat = useMemo(() => {
    if (!kitab || !pasal) return [] as string[];
    return kitab.pasal[pasal - 1] ?? [];
  }, [kitab, pasal]);

  const potongan = useMemo(() => buatPotongan(ayat), [ayat]);

  const hentikan = useCallback(() => {
    const a = audioRef.current;
    if (a) {
      a.pause();
      a.removeAttribute("src");
      a.load();
    }
    setMemutar(false);
    setPotonganAktif(-1);
    setWaktu(0);
    setDurasi(0);
  }, []);

  const putar = useCallback(
    (indeks: number) => {
      if (!kitab || !potongan[indeks]) return;
      const a = audioRef.current;
      if (!a) return;
      const p = potongan[indeks];
      a.src = urlSuara(versi, kitab.kode, pasal, p);
      a.playbackRate = laju;
      a.play().catch(() => setMemutar(false));
      setPotonganAktif(indeks);
      setMemutar(true);
      setWaktu(0);
      setDurasi(0);
      // hangatkan dua potongan berikutnya agar jeda antar potongan pendek
      for (const n of [1, 2]) {
        const berikut = potongan[indeks + n];
        if (berikut && kitab)
          fetch(urlSuara(versi, kitab.kode, pasal, berikut), { cache: "force-cache" }).catch(() => {});
      }
    },
    [kitab, potongan, versi, pasal, laju],
  );

  // lanjut otomatis: potongan berikut, lalu pasal berikut
  const lanjut = useCallback(() => {
    if (potonganAktif < 0) return;
    if (potonganAktif + 1 < potongan.length) {
      putar(potonganAktif + 1);
      return;
    }
    if (kitab && pasal < kitab.pasal.length) {
      setPotonganAktif(-1);
      setMemutar(false);
      setPasal(pasal + 1);
      return;
    }
    hentikan();
  }, [potonganAktif, potongan.length, kitab, pasal, putar, hentikan]);

  // setelah pindah pasal, mulai lagi dari awal kalau sedang memutar
  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    if (!memutar) return;
    const t = setTimeout(() => putar(0), 60);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pasal]);

  // sorot ayat
  const ayatAktif = useMemo(() => {
    const p = potongan[potonganAktif];
    if (!p || durasi <= 0) return sorotRef.current;
    const total = p.karakter || 1;
    let jalan = 0;
    for (let i = p.dari; i <= p.sampai; i++) {
      jalan += (ayat[i]?.length ?? 0) + 1;
      if (waktu / durasi <= jalan / total) return i;
    }
    return p.sampai;
  }, [potongan, potonganAktif, waktu, durasi, ayat]);

  useEffect(() => {
    if (ayatAktif == null) return;
    sorotRef.current = ayatAktif;
    const el = document.querySelector(`[data-ayat="${ayatAktif + 1}"]`);
    el?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [ayatAktif]);

  function gantiVersi(v: Versi) {
    if (v === versi) return;
    hentikan();
    setVersi(v);
  }

  function bukaKitab(k: string) {
    hentikan();
    setKode(k);
    setPasal(0);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function bukaPasal(n: number) {
    hentikan();
    setPasal(n);
  }

  const info = daftar.find((d) => d.kode === kode);

  // Edge TTS menghasilkan MP3 tanpa header durasi, jadi `audio.duration` sering
  // kosong. Perkiraan dari jumlah karakter (±15,4 karakter/detik) dipakai
  // sebagai gantinya supaya bilah kemajuan tetap bergerak.
  const karakterPotongan = potongan[potonganAktif]?.karakter ?? 0;
  const total = Number.isFinite(durasi) && durasi > 0 ? durasi : karakterPotongan / 15.4;
  const persen = total > 0 ? Math.min(100, (waktu / total) * 100) : 0;

  // ---------------- tampilan
  return (
    <div className="mx-auto max-w-3xl px-4 pb-40 pt-6 sm:py-10 sm:pb-32">
      <p className="label-kecil text-ungu">Alkitab</p>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <h1 className="judul-rapat text-[28px] text-plum sm:text-[36px]">
          {kode && info ? (pasal ? `${info.nama} ${pasal}` : info.nama) : "Baca Alkitab"}
        </h1>
        <div className="flex items-center gap-1 rounded-full bg-krem-2 p-1 shadow-[inset_0_0_0_1px_rgba(74,35,82,0.06)]">
          <button onClick={() => gantiVersi("tb")} className={kelasTombol(versi === "tb")} type="button">
            TB
          </button>
          <button onClick={() => gantiVersi("bimk")} className={kelasTombol(versi === "bimk")} type="button">
            BIMK
          </button>
        </div>
      </div>
      <p className="mt-1 text-[13px] text-tinta-3">{NAMA_VERSI[versi]}</p>

      {/* pilih kitab */}
      {!kode && (
        <div className="mt-6 space-y-6">
          {[daftar.slice(0, PL), daftar.slice(PL)].map((grup, gi) => (
            <section key={gi}>
              <h2 className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-tinta-3">
                {gi === 0 ? "Perjanjian Lama" : "Perjanjian Baru"}
              </h2>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-2.5">
                {daftar.length === 0
                  ? // kerangka setinggi tombol asli sampai daftar.json siap,
                    // supaya kaki halaman tidak melompat (CLS)
                    Array.from({ length: gi === 0 ? PL : 27 }, (_, i) => (
                      <div key={i} aria-hidden className="kartu min-h-12" />
                    ))
                  : grup.map((b) => (
                      <button
                        key={b.kode}
                        type="button"
                        onClick={() => bukaKitab(b.kode)}
                        className="kartu kartu-naik kartu-alkitab inline-flex min-h-12 items-center px-3.5 py-3 text-left text-[14.5px] font-medium text-tinta"
                      >
                        {b.nama}
                      </button>
                    ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* pilih pasal */}
      {kode && kitab && !pasal && (
        <div className="mt-6">
          <button
            type="button"
            onClick={() => {
              hentikan();
              setKode("");
              setPasal(0);
            }}
            className="inline-flex min-h-11 min-w-11 items-center justify-center text-[13px] font-semibold text-ungu"
          >
            ← Semua kitab
          </button>
          <div className="grid grid-cols-6 gap-2 sm:grid-cols-10 sm:gap-2.5">
            {kitab.pasal.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => bukaPasal(i + 1)}
                className="kartu kartu-naik kartu-alkitab inline-flex min-h-12 min-w-11 items-center justify-center py-3 text-center text-[14.5px] font-medium text-tinta"
              >
                {i + 1}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* isi pasal */}
      {kode && pasal > 0 && (
        <div className="mt-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                hentikan();
                setPasal(0);
              }}
              className="inline-flex min-h-11 min-w-11 items-center justify-center text-[13px] font-semibold text-ungu"
            >
              ← Pasal lain
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={pasal <= 1}
                onClick={() => bukaPasal(pasal - 1)}
                className="kartu inline-flex min-h-11 min-w-11 items-center justify-center px-3 py-1.5 text-[13px] font-medium text-tinta disabled:opacity-40"
              >
                ‹ Sebelumnya
              </button>
              <button
                type="button"
                disabled={!kitab || pasal >= (kitab?.pasal.length ?? 0)}
                onClick={() => bukaPasal(pasal + 1)}
                className="kartu inline-flex min-h-11 min-w-11 items-center justify-center px-3 py-1.5 text-[13px] font-medium text-tinta disabled:opacity-40"
              >
                Berikutnya ›
              </button>
            </div>
          </div>

          {memuat && <p className="py-8 text-center text-[14px] text-tinta-3">Memuat teks…</p>}

          <div className="kartu p-5 sm:p-7">
            {ayat.map((t, i) => (
              <p
                key={i}
                data-ayat={i + 1}
                onClick={() => {
                  const idx = potongan.findIndex((p) => i >= p.dari && i <= p.sampai);
                  if (idx >= 0) putar(idx);
                }}
                className={`cursor-pointer rounded px-1.5 py-1 text-[17px] leading-[1.9] transition-colors ${
                  ayatAktif === i ? "bg-lavender text-plum" : "text-tinta"
                }`}
              >
                <sup className="mr-1 text-[11px] font-semibold text-ungu">{i + 1}</sup>
                {t}
              </p>
            ))}
            <p className="mt-5 border-t border-garis pt-3 text-[11.5px] text-tinta-3">{KREDIT[versi]}</p>
          </div>
        </div>
      )}

      {/* pemutar */}
      {kode && pasal > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-garis bg-kertas/95 backdrop-blur">
          <div className="mx-auto max-w-3xl px-4 py-3">
            <audio
              ref={audioRef}
              onTimeUpdate={(e) => setWaktu(e.currentTarget.currentTime)}
              onLoadedMetadata={(e) => {
                setDurasi(e.currentTarget.duration);
                e.currentTarget.playbackRate = laju;
              }}
              onEnded={lanjut}
              onPlay={() => setMemutar(true)}
              onPause={() => setMemutar(false)}
              preload="auto"
            />
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  if (memutar) {
                    audioRef.current?.pause();
                  } else if (potonganAktif >= 0) {
                    audioRef.current?.play().catch(() => {});
                  } else {
                    putar(0);
                  }
                }}
                className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-plum text-white"
                aria-label={memutar ? "Jeda" : "Putar"}
              >
                {memutar ? (
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                    <rect x="3" y="2" width="4" height="12" rx="1" />
                    <rect x="9" y="2" width="4" height="12" rx="1" />
                  </svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                    <path d="M4 2.5v11l9-5.5z" />
                  </svg>
                )}
              </button>

              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2 text-[12px] text-tinta-3">
                  <span className="truncate">
                    {kitab?.nama} {pasal}
                    {potongan[potonganAktif] ? ` · ayat ${potongan[potonganAktif].dari + 1}–${potongan[potonganAktif].sampai + 1}` : ""}
                  </span>
                  <span className="shrink-0 tabular-nums">
                    {formatWaktu(waktu)} / {formatWaktu(total)}
                  </span>
                </div>
                <div
                  className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-krem-3"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(persen)}
                  aria-label="Kemajuan audio"
                >
                  <div className="h-full rounded-full bg-ungu" style={{ width: `${persen}%` }} />
                </div>
              </div>

              <select
                value={laju}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setLaju(v);
                  if (audioRef.current) audioRef.current.playbackRate = v;
                }}
                className="min-h-11 shrink-0 rounded-lg border border-garis bg-kertas px-2 py-1 text-[12px] text-tinta"
                aria-label="Kecepatan"
              >
                <option value={0.8}>0,8×</option>
                <option value={1}>1×</option>
                <option value={1.2}>1,2×</option>
                <option value={1.4}>1,4×</option>
              </select>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function formatWaktu(d: number) {
  if (!Number.isFinite(d) || d <= 0) return "0:00";
  const m = Math.floor(d / 60);
  const s = Math.floor(d % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

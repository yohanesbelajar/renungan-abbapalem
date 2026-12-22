"use client";

// Pemutar audio renungan. Daftar audio dibaca di server (lib/audio) dan
// dikirim sebagai prop; komponen ini hanya memutar MP3 dari Supabase Storage.

import { useCallback, useEffect, useRef, useState } from "react";

const KUNCI_POSISI = "audio-posisi";
const KUNCI_LAJU = "audio-laju";

function bacaPosisi(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(KUNCI_POSISI) || "{}");
  } catch {
    return {};
  }
}

function simpanPosisi(slug: string, detik: number) {
  try {
    const semua = bacaPosisi();
    if (detik > 3) semua[slug] = Math.round(detik);
    else delete semua[slug];
    localStorage.setItem(KUNCI_POSISI, JSON.stringify(semua));
  } catch {}
}

function jam(detik: number): string {
  if (!Number.isFinite(detik) || detik < 0) detik = 0;
  const m = Math.floor(detik / 60);
  const s = Math.floor(detik % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function PemutarAudio({
  slug,
  judul,
  src,
  durasi,
}: {
  slug: string;
  judul: string;
  src: string;
  durasi: number;
}) {
  const audio = useRef<HTMLAudioElement>(null);
  const [main, setMain] = useState(false);
  const [waktu, setWaktu] = useState(0);
  const [total, setTotal] = useState(durasi);
  const [laju, setLaju] = useState(1);
  const [galat, setGalat] = useState(false);

  // Kecepatan tersimpan dibaca saat metadata audio siap (bukan di effect:
  // setState di dalam effect memicu render berantai).
  function terapkanLaju(a: HTMLAudioElement) {
    const l = Number(localStorage.getItem(KUNCI_LAJU) || "1");
    const pakai = l >= 0.75 && l <= 1.5 ? l : 1;
    a.playbackRate = pakai;
    setLaju(pakai);
  }

  function pulihkanPosisi(a: HTMLAudioElement) {
    const pos = bacaPosisi()[slug];
    if (pos && pos < (a.duration || Infinity) - 10) a.currentTime = pos;
    terapkanLaju(a);
  }

  // MediaSession: judul di layar kunci + kontrol headset/mobil.
  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: judul,
      artist: "Saat Teduh Abbalove Palem",
      album: "Renungan harian",
    });
    navigator.mediaSession.setActionHandler("play", () => audio.current?.play());
    navigator.mediaSession.setActionHandler("pause", () => audio.current?.pause());
    navigator.mediaSession.setActionHandler("seekbackward", () => {
      if (audio.current) audio.current.currentTime -= 15;
    });
    navigator.mediaSession.setActionHandler("seekforward", () => {
      if (audio.current) audio.current.currentTime += 15;
    });
    return () => {
      if (!("mediaSession" in navigator)) return;
      navigator.mediaSession.setActionHandler("play", null);
      navigator.mediaSession.setActionHandler("pause", null);
      navigator.mediaSession.setActionHandler("seekbackward", null);
      navigator.mediaSession.setActionHandler("seekforward", null);
    };
  }, [judul]);

  const alih = useCallback(() => {
    const a = audio.current;
    if (!a) return;
    if (a.paused) {
      a.play().catch(() => setGalat(true));
    } else {
      a.pause();
    }
  }, []);

  function ubahLaju(v: number) {
    setLaju(v);
    if (audio.current) audio.current.playbackRate = v;
    try {
      localStorage.setItem("audio-laju", String(v));
    } catch {}
  }

  function maju(d: number) {
    if (audio.current) audio.current.currentTime = Math.max(0, audio.current.currentTime + d);
  }

  if (galat && !total) return null;

  return (
    <div className="pemutar-audio mt-5 border-y border-garis-tipis py-2.5">
      <audio
        ref={audio}
        src={src}
        preload="none"
        onPlay={() => setMain(true)}
        onPause={() => {
          setMain(false);
          if (audio.current) simpanPosisi(slug, audio.current.currentTime);
        }}
        onTimeUpdate={(e) => setWaktu(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          setTotal(e.currentTarget.duration || durasi);
          pulihkanPosisi(e.currentTarget);
        }}
        onEnded={() => {
          setMain(false);
          simpanPosisi(slug, 0);
        }}
        onError={() => setGalat(true)}
      />

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={alih}
          aria-label={main ? "Jeda audio" : "Dengarkan renungan"}
          className="tombol-putar flex h-12 w-12 flex-none items-center justify-center rounded-[2px] bg-plum transition hover:brightness-110"
        >
          {main ? (
            <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
              <rect x="3" y="2" width="3.5" height="12" rx="1" />
              <rect x="9.5" y="2" width="3.5" height="12" rx="1" />
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
              <path d="M4 2.4v11.2c0 .5.55.8.97.53l8.4-5.6a.64.64 0 0 0 0-1.06l-8.4-5.6A.64.64 0 0 0 4 2.4Z" />
            </svg>
          )}
        </button>

        <input
          type="range"
          min={0}
          max={Math.max(Math.round(total), 1)}
          step={1}
          value={Math.min(waktu, total)}
          aria-label="Posisi audio"
          onChange={(e) => {
            const v = Number(e.target.value);
            setWaktu(v);
            if (audio.current) audio.current.currentTime = v;
          }}
          className="h-1.5 min-w-0 flex-1 cursor-pointer appearance-none rounded-full bg-garis accent-[#8a2c86]"
        />
      </div>

      <div className="mt-1.5 flex flex-wrap items-center gap-1 sm:pl-[58px]">
        <button
          type="button"
          onClick={() => maju(-15)}
          aria-label="Mundur 15 detik"
          className="inline-flex min-h-11 min-w-16 items-center justify-center rounded-[2px] px-1.5 text-[13px] font-semibold text-tinta-3 transition hover:text-ungu"
        >
          −15 dtk
        </button>
        <button
          type="button"
          onClick={() => maju(15)}
          aria-label="Maju 15 detik"
          className="inline-flex min-h-11 min-w-16 items-center justify-center rounded-[2px] px-1.5 text-[13px] font-semibold text-tinta-3 transition hover:text-ungu"
        >
          +15 dtk
        </button>
        <span className="ml-1 text-[13px] tabular-nums text-tinta-3">
          {galat ? "gagal" : `${jam(waktu)} / ${jam(total)}`}
        </span>
        <select
          value={laju}
          onChange={(e) => ubahLaju(Number(e.target.value))}
          aria-label="Kecepatan audio"
          className="ml-auto min-h-11 min-w-[4.5rem] rounded-[2px] border border-garis px-2 text-[13px] font-semibold text-tinta-2"
        >
          {[0.75, 1, 1.25, 1.5].map((v) => (
            <option key={v} value={v}>
              {String(v).replace(".", ",")}×
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

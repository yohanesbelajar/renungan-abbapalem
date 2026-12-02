"use client";

import { useEffect, useRef, useState } from "react";

// Tombol musik Natal di header — figur Santa (desain yang dipilih Jo, 2 Des 2026).
// Klik = musik jalan, klik lagi = berhenti. Volume pelan (0,2) dan loop.
// Browser melarang autoplay tanpa gesture pengunjung, jadi TIDAK ada pemutaran
// otomatis — keadaan direset setiap muat halaman.
// Musik: "Jingle Bells (Calm)" Kevin MacLeod (incompetech.com), CC BY 3.0
// (atribusi wajib — lihat Footer.tsx). Berkas: public/natal/jingle-bells.mp3.

const VOLUME = 0.2;

export default function TombolMusikNatal() {
  const [main, setMain] = useState(false);
  const [siap, setSiap] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Tanda "bisa diputar" baru diketahui di klien — cegah klik saat belum siap.
  useEffect(() => {
    setSiap(true);
  }, []);

  async function alih() {
    const a = audioRef.current;
    if (!a) return;
    if (main) {
      a.pause();
      setMain(false);
      return;
    }
    try {
      a.volume = VOLUME;
      await a.play();
      setMain(true);
    } catch {
      // Gagal memutar (mis. file belum termuat) — keadaan tetap mati.
      setMain(false);
    }
  }

  return (
    <>
      <audio
        ref={audioRef}
        src="/natal/jingle-bells.mp3"
        loop
        preload="none"
        onEnded={() => setMain(false)}
        onPause={() => setMain(false)}
      />
      <button
        type="button"
        onClick={alih}
        disabled={!siap}
        aria-pressed={main}
        aria-label={
          main
            ? "Hentikan musik Natal"
            : "Putar musik Natal"
        }
        title={main ? "Hentikan musik" : "Putar musik Natal"}
        className="tombol-musik-natal"
      >
        {/* Figur Santa bertekuk lutut memegang lonceng — SVG, bukan gambar raster */}
        <svg
          viewBox="3 3 65 62"
          width={44}
          height={44}
          aria-hidden="true"
          focusable="false"
        >
          <ellipse cx="28" cy="57.5" rx="6.5" ry="4.2" fill="#efefef" stroke="#bdbdbd" strokeWidth="1" />
          <ellipse cx="45" cy="57.5" rx="6.5" ry="4.2" fill="#efefef" stroke="#bdbdbd" strokeWidth="1" />
          <path d="M13 47 C 13 34, 24 29, 36 29 C 50 29, 58 36, 57 47 Z" fill="#e5484d" />
          <ellipse cx="36" cy="31" rx="10" ry="8" fill="#ffcf9e" />
          <path
            d="M23 37 C 19 46, 25 56, 36 56 C 47 56, 53 46, 49 37 C 43 42, 29 42, 23 37 Z"
            fill="#fff"
            stroke="#e3e3e3"
            strokeWidth="1"
          />
          <path d="M28 48 C 31 51.5, 41 51.5, 44 48" stroke="#e3e3e3" strokeWidth="1.2" fill="none" />
          <path
            d="M30 31 q2.6 -2.8 5.2 0 M37.8 31 q2.6 -2.8 5.2 0"
            stroke="#4a3208"
            strokeWidth="1.9"
            fill="none"
            strokeLinecap="round"
          />
          <circle cx="36" cy="34.8" r="3.5" fill="#ffcf9e" stroke="#f0b183" strokeWidth="1" />
          <path d="M17 23 C 17 10, 30 5, 42 7 C 54 9, 58 16, 55 22 L 51 24 Z" fill="#e5484d" />
          <path
            d="M55 22 C 59 24, 61.5 28, 59.5 32"
            stroke="#e5484d"
            strokeWidth="7"
            fill="none"
            strokeLinecap="round"
          />
          <circle cx="59.5" cy="33.5" r="5" fill="#fff" stroke="#e3e3e3" strokeWidth="1" />
          <rect x="14" y="18.5" width="43" height="9.5" rx="4.75" fill="#fff" stroke="#e3e3e3" strokeWidth="1" />
          <path
            d="M20 35 C 14 31, 11.5 26.5, 12.5 22"
            stroke="#e5484d"
            strokeWidth="7"
            fill="none"
            strokeLinecap="round"
          />
          <path d="M17.5 31 l-3.4 2 M14.8 27 l-3.4 1.7" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="13" cy="19.5" r="4.2" fill="#ffcf9e" stroke="#f0b183" strokeWidth="1" />
          <line x1="13" y1="23.5" x2="13" y2="34" stroke="#666" strokeWidth="1" />
          <path
            d="M13 34 C 9.5 34.5, 8 38, 7.5 42 L 18.5 42 C 18 38, 16.5 34.5, 13 34 Z"
            fill="#f5c518"
            stroke="#c2860f"
            strokeWidth="1"
          />
          <rect x="6.5" y="41.5" width="13" height="3.4" rx="1.7" fill="#e8ad35" stroke="#c2860f" strokeWidth="1" />
          <circle cx="13" cy="47" r="2.4" fill="#cf9412" stroke="#c2860f" strokeWidth="1" />
          <path
            d="M10.6 37 C 9.9 38.6, 9.7 40, 9.7 41.2"
            stroke="rgba(255,255,255,.7)"
            strokeWidth="1.4"
            fill="none"
            strokeLinecap="round"
          />
          <path d="M29 12 c-3.2-2.2-6.4-1.2-6.4 2 c3.2 1.1 5.3 0 6.4-2 z" fill="#2f6b46" />
          <path d="M29.5 12 c1-3.2 4.2-4.2 6.4-2 c-1.1 3.2-3.2 4.2-6.4 2 z" fill="#3c855a" />
          <circle cx="33" cy="10.1" r="1.7" fill="#f5c518" />
        </svg>
        <svg
          className="tombol-musik-gelombang"
          width={12}
          height={12}
          viewBox="0 0 12 12"
          aria-hidden="true"
          focusable="false"
        >
          <path
            d="M2 4.5 a4 4 0 0 1 0 3 M5 3 a6.5 6.5 0 0 1 0 6"
            stroke="#b98a2e"
            strokeWidth="1.6"
            fill="none"
            strokeLinecap="round"
          />
        </svg>
      </button>
    </>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";

// Tombol "Jadikan aplikasi" di panel Menu — hanya muncul bila situs belum
// berjalan sebagai aplikasi terpasang.
//
// Tiga keadaan (rancangan bagian 7):
//  a. sudah berjalan sebagai aplikasi (display-mode standalone / navigator.standalone)
//     -> tombol tidak pernah dirender;
//  b. Chrome yang menawarkan pemasangan (beforeinstallprompt) -> tombol memanggil
//     prompt() Chrome langsung; setelah dipanggil/tutup tombol sembunyi;
//  c. iPhone/Safari -> tombol menampilkan lembar panduan singkat Bagikan ->
//     Tambah ke Layar Utama;
//  d. browser lain tanpa tawaran -> tombol tidak muncul.
//
// Tidak ada permintaan jaringan; semua pemeriksaan di browser pembaca.

type TawaranPasang = Event & {
  prompt: () => Promise<void>;
  userChoice?: Promise<{ outcome: "accepted" | "dismissed" }>;
};

// Peristiwa Chrome bisa datang sebelum React sempat merender. Pendengar
// dipasang saat modul ini dieksekusi (sebelum hidrasi) dan peristiwanya
// ditahan di sini sampai tombol sempat memakainya.
let tawaran: TawaranPasang | null = null;
const EV_TAWARAN = "sate-tawaran-pasang";

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    tawaran = e as TawaranPasang;
    window.dispatchEvent(new Event(EV_TAWARAN));
  });
  window.addEventListener("appinstalled", () => {
    tawaran = null;
    window.dispatchEvent(new Event(EV_TAWARAN));
  });
}

type Mode = "sembunyi" | "chrome" | "iphone";

function berjalanSebagaiAplikasi(): boolean {
  const media = [
    "(display-mode: standalone)",
    "(display-mode: minimal-ui)",
    "(display-mode: fullscreen)",
  ];
  if (media.some((m) => window.matchMedia(m).matches)) return true;
  // iPhone/Safari lama: properti non-standar.
  return (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

function iphoneSafari(): boolean {
  const ua = navigator.userAgent;
  const iphone =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (!iphone) return false;
  // Browser lain di iOS memakai WebKit tapi bukan Safari — tombolnya beda-beda,
  // jadi tidak diberi panduan (rancangan bagian 7c).
  if (/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua)) return false;
  return /Safari\//.test(ua);
}

function modeSekarang(): Mode {
  if (berjalanSebagaiAplikasi()) return "sembunyi";
  if (tawaran) return "chrome";
  if (iphoneSafari()) return "iphone";
  return "sembunyi";
}

export default function TombolJadikanAplikasi() {
  // null = belum dinilai (server & render pertama) -> tidak merender apa pun.
  // Keputusan diambil sebelum tombol tampil, jadi tidak ada kedipan.
  const [mode, setMode] = useState<Mode | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [lembar, setLembar] = useState(false);

  useEffect(() => {
    const nilai = () => setMode(modeSekarang());
    const t = setTimeout(nilai, 0);
    const dengar = () => nilai();
    window.addEventListener(EV_TAWARAN, dengar);
    // Bila pengunjung memasang dari tempat lain lalu kembali ke tab ini.
    const mq = window.matchMedia("(display-mode: standalone)");
    mq.addEventListener?.("change", dengar);
    return () => {
      clearTimeout(t);
      window.removeEventListener(EV_TAWARAN, dengar);
      mq.removeEventListener?.("change", dengar);
    };
  }, []);

  const pasang = useCallback(async () => {
    if (mode === "chrome") {
      const t = tawaran;
      if (!t || sibuk) return;
      setSibuk(true);
      tawaran = null;
      try {
        await t.prompt();
        // Tunggu pilihan pengunjung, lalu tombol hilang — tawaran Chrome
        // hangus untuk sesi ini. Chrome akan menawarkan lagi saat halaman
        // dibuka berikutnya.
        await t.userChoice;
      } catch {
        // prompt ditolak/dibatalkan — sembunyikan saja.
      }
      setSibuk(false);
      setMode("sembunyi");
    } else if (mode === "iphone") {
      setLembar(true);
    }
  }, [mode, sibuk]);

  if (mode === null || mode === "sembunyi") return null;

  return (
    <>
      <button
        type="button"
        onClick={pasang}
        disabled={sibuk}
        className="menu-pil"
        data-tombol-aplikasi
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="7" y="2.8" width="10" height="18.4" rx="2.2" />
          <path d="M12 7.4v6.4" />
          <path d="M9.7 11.7 12 14l2.3-2.3" />
        </svg>
        <span className="t">Jadikan aplikasi</span>
      </button>

      {lembar && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="judul-panduan-aplikasi"
          onClick={() => setLembar(false)}
        >
          <div
            className="kartu w-full max-w-md p-5 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h2
              id="judul-panduan-aplikasi"
              className="judul-editorial text-[22px] text-plum"
            >
              Pasang sebagai aplikasi
            </h2>
            <ol className="mt-4 space-y-3 text-[15px] leading-relaxed text-tinta-2">
              <li className="flex gap-3">
                <span className="font-semibold text-ungu">1.</span>
                <span>
                  Ketuk tombol <strong className="font-semibold text-tinta">Bagikan</strong>{" "}
                  (kotak dengan panah ke atas) di bawah layar.
                  <svg
                    viewBox="0 0 24 24"
                    width="20"
                    height="20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="mt-1 block text-ungu"
                    aria-hidden="true"
                  >
                    <path d="M12 15V3.6" />
                    <path d="M8.4 7.2 12 3.6l3.6 3.6" />
                    <path d="M6 11.4v7.2a1.8 1.8 0 0 0 1.8 1.8h8.4a1.8 1.8 0 0 0 1.8-1.8v-7.2" />
                  </svg>
                </span>
              </li>
              <li className="flex gap-3">
                <span className="font-semibold text-ungu">2.</span>
                <span>
                  Pilih <strong className="font-semibold text-tinta">Tambah ke Layar Utama</strong>.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="font-semibold text-ungu">3.</span>
                <span>
                  Ketuk <strong className="font-semibold text-tinta">Tambah</strong>.
                </span>
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setLembar(false)}
              className="btn btn-sekunder mt-5 w-full"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </>
  );
}

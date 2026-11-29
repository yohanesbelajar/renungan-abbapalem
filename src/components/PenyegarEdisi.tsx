"use client";

// Penyegar edisi — memastikan yang tampil saat aplikasi dibuka adalah saat
// teduh yang berlaku, bukan edisi yang tersimpan dari kemarin.
//
// Sebabnya bukan data: database sudah memuat edisi hari itu sejak ±02.00 WIB,
// dan halaman edisi selalu dinamis. Yang basi adalah TAMPILAN di HP: WebAPK
// Android membuka kembali halaman terakhir tanpa memuat ulang, dan service
// worker memakai salinan halaman bila jaringan tersendat.
//
// Cara kerja: setiap aplikasi dibuka/dikembalikan ke depan (visibilitychange,
// pageshow, focus) dan tiap 5 menit selama terlihat, ambil tanggal edisi
// terbit terbaru dari /api/edisi-terkini, lalu bandingkan dengan tanggal yang
// tercetak di halaman (atribut data-edisi-terkini).
//   - Beranda yang memuat edisi lama -> router.refresh() (diam-diam, tanpa
//     mengubah posisi gulir).
//   - Halaman edisi lama -> munculkan pemberitahuan kecil ke edisi terbaru;
//     tidak dipaksa pindah supaya pembaca yang memang sedang membaca edisi
//     lama tidak terlempar.
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

type Edisi = { tanggal: string; slug: string; judul: string };

const JEDA_MS = 45_000; // jarak minimal antar pemeriksaan biasa
// Pemeriksaan berkala hanya untuk halaman yang DIBIARKAN TERBUKA (mis. melewati
// tengah malam). Pemicu utama tetap saat aplikasi dibuka/dikembalikan ke depan.
// 15 menit, bukan 5: satu pemeriksaan hanya 110 byte + satu baris Supabase, dan
// halaman yang sedang dibaca tidak perlu diperiksa sesering itu.
const JEDA_TERBUKA_MS = 900_000;
const MAKS_SEGARKAN = 3; // batas penyegaran per muat halaman (anti-ulang tanpa henti)

export default function PenyegarEdisi() {
  const router = useRouter();
  const pathname = usePathname();
  const [baru, setBaru] = useState<Edisi | null>(null);
  const [tutup, setTutup] = useState(false);
  const terakhir = useRef(0);
  const jalan = useRef(false);
  const disegarkan = useRef(0);

  const sudahTersembunyi = useRef(false);

  const periksa = useCallback(
    async (segera = false, bolehBanner = true) => {
      if (jalan.current) return;
      const kini = Date.now();
      if (!segera && kini - terakhir.current < JEDA_MS) return;
      terakhir.current = kini;
      jalan.current = true;
      try {
        const res = await fetch("/api/edisi-terkini", { cache: "no-store" });
        if (!res.ok) return;
        const edisi: Edisi | null = await res.json().catch(() => null);
        if (!edisi?.tanggal) return;

        const penanda = document.querySelector("[data-edisi-terkini]");
        const tampil = penanda?.getAttribute("data-edisi-terkini");
        // Halaman tanpa penanda, atau sudah memuat edisi terbaru.
        if (!tampil || tampil >= edisi.tanggal) {
          setBaru(null);
          return;
        }

        // Halaman memuat edisi lama.
        if (pathname === "/" && disegarkan.current < MAKS_SEGARKAN) {
          disegarkan.current += 1;
          setBaru(null);
          router.refresh();
          return;
        }
        // Halaman edisi lama: beri tahu, tetapi HANYA kalau halaman ini dibuka
        // kembali setelah ditinggal (aplikasi di latar) — pembaca yang sedang
        // menelusuri arsip tidak diganggu pemberitahuan di tiap edisi lama.
        if (bolehBanner) setBaru(edisi);
      } catch {
        // Jaringan putus/lambat — biarkan halaman apa adanya; coba lagi nanti.
      } finally {
        jalan.current = false;
      }
    },
    [pathname, router]
  );

  useEffect(() => {
    const saatTerlihat = () => {
      if (document.visibilityState === "visible") {
        // Kembali ke depan setelah ditinggal = aplikasi dibuka dari latar.
        void periksa(true, sudahTersembunyi.current);
      } else {
        sudahTersembunyi.current = true;
      }
    };
    const saatFokus = () => void periksa(false, sudahTersembunyi.current);

    // Pemeriksaan pertama digeser keluar dari badan effect (aturan
    // react-hooks/set-state-in-effect): setState hanya dari callback.
    // Pada muat pertama cukup segarkan beranda; jangan munculkan pemberitahuan
    // saat pengunjung baru membuka edisi lama dari arsip.
    const awal = window.setTimeout(() => void periksa(true, false), 0);
    document.addEventListener("visibilitychange", saatTerlihat);
    window.addEventListener("pageshow", saatFokus);
    window.addEventListener("focus", saatFokus);
    const jam = window.setInterval(() => {
      if (document.visibilityState === "visible") void periksa(false, true);
    }, JEDA_TERBUKA_MS);

    return () => {
      window.clearTimeout(awal);
      document.removeEventListener("visibilitychange", saatTerlihat);
      window.removeEventListener("pageshow", saatFokus);
      window.removeEventListener("focus", saatFokus);
      window.clearInterval(jam);
    };
  }, [periksa]);

  if (!baru || tutup) return null;

  return (
    <div
      role="status"
      data-pemberitahuan-edisi
      className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-md rounded-2xl border border-white/20 bg-plum px-4 py-3 pr-11 text-white shadow-[0_12px_30px_rgba(31,27,24,0.28)] sm:bottom-6"
    >
      <button
        type="button"
        onClick={() => setTutup(true)}
        aria-label="Tutup pemberitahuan"
        className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full text-[16px] leading-none text-white/70 transition hover:bg-white/10 hover:text-white"
      >
        ×
      </button>
      <p className="label-kecil text-[10.5px] text-senja-muda">
        Saat teduh hari ini sudah terbit
      </p>
      <Link
        href={`/saat-teduh/${baru.slug}`}
        className="mt-1 block text-[14.5px] font-semibold leading-snug text-white hover:underline"
      >
        {baru.judul}
      </Link>
    </div>
  );
}

"use client";

import Link from "next/link";
import { Suspense, useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { EV_TAB_BERANDA, bacaTabDariLokasi, beritahuTab, type TabBeranda } from "@/lib/tab-beranda";

// Tab Renungan | Menu di puncak layar — tampil di SEMUA halaman (perintah Jo
// 21 Des 2026, tafsir A: tab gaya Chrome, isi berganti penuh di bawahnya).
// Pengganti icon home: "Renungan" selalu membawa pulang ke `/`, "Menu" membuka
// panel 7 tombol bulat di beranda lewat `/?tab=menu`.
// Di beranda klik tab tidak memuat ulang halaman: URL diganti (router) dan
// panel BerandaTab diberi tahu lewat peristiwa window.
//
// Keadaan tab dibaca dari URL (bukan hanya dari klik): `usePathname()` saja
// TIDAK cukup — pada halaman beranda yang di-render ulang ISR nilainya null
// sehingga kedua tab tampil `aria-selected="false"` di HTML server (temuan
// tinjauan 21 Des 2026). `useSearchParams()` menyertakan `?tab=menu` pada
// render server, jadi HTML pertama sudah benar untuk `/` maupun `/?tab=menu`.
// Halaman lain (statis) memakai Renungan sebagai tab aktif — satu tab selalu
// menyala, sama seperti tab Chrome.
// Dibungkus Suspense supaya halaman statis lain (topik, tentang, …) tetap
// boleh dibangun tanpa memaksa render per permintaan.

type Props = {
  aktif: TabBeranda;
  diBeranda: boolean;
  pilih?: (ke: TabBeranda, e: MouseEvent<HTMLAnchorElement>) => void;
  tombolPapan?: (e: KeyboardEvent<HTMLAnchorElement>) => void;
  refRenungan?: React.RefObject<HTMLAnchorElement | null>;
  refMenu?: React.RefObject<HTMLAnchorElement | null>;
};

// Ikon tab diambil dari mockup tafsir A (buku terbuka & kisi empat kotak).
function IkonBuku() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 6.5C10.5 5.4 8.6 5 6 5H3v13h3c2.6 0 4.5.4 6 1.5 1.5-1.1 3.4-1.5 6-1.5h3V5h-3c-2.6 0-4.5.4-6 1.5Z" />
      <path d="M12 6.5V19" />
    </svg>
  );
}

function IkonKisi() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="2" />
    </svg>
  );
}

function TabTampilan({ aktif, diBeranda, pilih, tombolPapan, refRenungan, refMenu }: Props) {
  return (
    <div className="tab-dalam" role="tablist" aria-label="Pilih tampilan">
      <Link
        href="/"
        id="tab-renungan"
        role="tab"
        ref={refRenungan}
        aria-selected={aktif === "renungan"}
        aria-controls={diBeranda ? "panel-renungan" : undefined}
        tabIndex={aktif === "menu" ? -1 : 0}
        className="tab-sate"
        onClick={pilih ? (e) => pilih("renungan", e) : undefined}
        onKeyDown={tombolPapan}
      >
        <IkonBuku />
        Renungan
      </Link>
      <Link
        href="/?tab=menu"
        id="tab-menu"
        role="tab"
        ref={refMenu}
        aria-selected={aktif === "menu"}
        aria-controls={diBeranda ? "panel-menu" : undefined}
        tabIndex={aktif === "menu" ? 0 : -1}
        className="tab-sate"
        onClick={pilih ? (e) => pilih("menu", e) : undefined}
        onKeyDown={tombolPapan}
      >
        <IkonKisi />
        Menu
      </Link>
    </div>
  );
}

// Tab "Renungan" hanya untuk halaman renungan: beranda (`/`, tanpa `?tab=menu`)
// dan halaman isi renungan (`/saat-teduh/<slug>`). Semua halaman lain
// (arsip, alkitab, grup, profil, tentang, admin, …) menyalakan tab "Menu"
// (perintah Jo, 21 Des 2026: "Renungan hanya untuk renungan saja.
// Selebihnya judul atasnya adalah 'menu'").
function tabDariLokasi(beranda: boolean, tabUrl: string | null, pathname: string | null): TabBeranda {
  if (beranda) return tabUrl === "menu" ? "menu" : "renungan";
  if (pathname && pathname.startsWith("/saat-teduh/")) return "renungan";
  return "menu";
}

function TabKepalaIsi() {
  const pathname = usePathname();
  const cari = useSearchParams();
  const router = useRouter();
  const diBeranda = pathname === "/";
  const dariUrl: TabBeranda = tabDariLokasi(diBeranda, cari.get("tab"), pathname);
  const [tab, setTab] = useState<TabBeranda>(dariUrl);
  const refRenungan = useRef<HTMLAnchorElement | null>(null);
  const refMenu = useRef<HTMLAnchorElement | null>(null);

  useEffect(() => {
    const baca = (ev?: Event) => {
      const dariPeristiwa = ev instanceof CustomEvent && (ev.detail === "menu" || ev.detail === "renungan");
      if (!diBeranda) setTab(tabDariLokasi(false, null, pathname));
      else setTab(dariPeristiwa ? (ev.detail as TabBeranda) : bacaTabDariLokasi());
    };
    // Digeser ke giliran berikutnya: aturan react-hooks menolak setState
    // langsung di badan effect.
    const t = setTimeout(() => baca(), 0);
    window.addEventListener(EV_TAB_BERANDA, baca);
    window.addEventListener("popstate", baca);
    return () => {
      clearTimeout(t);
      window.removeEventListener(EV_TAB_BERANDA, baca);
      window.removeEventListener("popstate", baca);
    };
  }, [diBeranda, dariUrl, pathname]);

  // Satu tab selalu menyala: beranda (& ?tab=menu) dan halaman isi renungan
  // → Renungan; halaman lain (arsip, alkitab, grup, profil, tentang, admin, …) → Menu.
  const aktif: TabBeranda = diBeranda ? tab : tabDariLokasi(false, null, pathname);

  function pilih(ke: TabBeranda, e: MouseEvent<HTMLAnchorElement>) {
    // Di halaman lain biarkan Link bekerja biasa (pindah ke / atau /?tab=menu).
    if (!diBeranda) return;
    e.preventDefault();
    setTab(ke);
    router.push(ke === "menu" ? "/?tab=menu" : "/", { scroll: false });
    beritahuTab(ke);
  }

  function tombolPapan(e: KeyboardEvent<HTMLAnchorElement>) {
    const kiri = e.currentTarget === refMenu.current;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      (kiri ? refRenungan : refMenu).current?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      refRenungan.current?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      refMenu.current?.focus();
    }
  }

  return (
    <TabTampilan
      aktif={aktif}
      diBeranda={diBeranda}
      pilih={pilih}
      tombolPapan={tombolPapan}
      refRenungan={refRenungan}
      refMenu={refMenu}
    />
  );
}

export default function TabKepala() {
  // Fallback Suspense (HTML server halaman statis) harus Menu — sama dengan
  // `tabDariLokasi()` untuk halaman selain beranda/renungan. Kalau Renungan,
  // halaman statis (/alkitab, /tentang, /topik/*) tampak menyalakan Renungan
  // sebelum hidrasi.
  return (
    <Suspense fallback={<TabTampilan aktif="menu" diBeranda={false} />}>
      <TabKepalaIsi />
    </Suspense>
  );
}

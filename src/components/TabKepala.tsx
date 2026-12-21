"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { EV_TAB_BERANDA, bacaTabDariLokasi, beritahuTab, type TabBeranda } from "@/lib/tab-beranda";

// Tab Renungan | Menu di kepala — tampil di SEMUA halaman (perintah Jo 21 Des 2026).
// Pengganti icon home: "Renungan" selalu membawa pulang ke `/`, "Menu" membuka
// panel 7 tombol bulat di beranda lewat `/?tab=menu`.
// Di beranda klik tab tidak memuat ulang halaman: URL diganti (router) dan
// panel BerandaTab diberi tahu lewat peristiwa window.
export default function TabKepala() {
  const pathname = usePathname();
  const router = useRouter();
  const diBeranda = pathname === "/";
  const [tab, setTab] = useState<TabBeranda>("renungan");
  const refRenungan = useRef<HTMLAnchorElement | null>(null);
  const refMenu = useRef<HTMLAnchorElement | null>(null);

  useEffect(() => {
    const baca = (ev?: Event) => {
      const dariPeristiwa = ev instanceof CustomEvent && (ev.detail === "menu" || ev.detail === "renungan");
      if (!diBeranda) setTab("renungan");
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
  }, [diBeranda]);

  const aktif: TabBeranda | null = diBeranda ? tab : null;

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
    <div className="tab-kepala" role="tablist" aria-label="Pilih tampilan">
      <Link
        href="/"
        id="tab-renungan"
        role="tab"
        ref={refRenungan}
        aria-selected={aktif === "renungan"}
        aria-controls={diBeranda ? "panel-renungan" : undefined}
        tabIndex={aktif === "menu" ? -1 : 0}
        className="tab-sate"
        onClick={(e) => pilih("renungan", e)}
        onKeyDown={tombolPapan}
      >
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
        onClick={(e) => pilih("menu", e)}
        onKeyDown={tombolPapan}
      >
        Menu
      </Link>
    </div>
  );
}

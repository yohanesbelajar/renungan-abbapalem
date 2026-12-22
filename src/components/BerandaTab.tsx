"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { muatSesi } from "@/lib/sesi-klien";
import TombolJadikanAplikasi from "./TombolJadikanAplikasi";
import { EV_TAB_BERANDA, bacaTabDariLokasi, type TabBeranda } from "@/lib/tab-beranda";

// Panel beranda (mockup2, disetujui Jo 21 Des 2026; tab pindah ke kepala 21 Des 2026;
// bentuk Menu = usul 1, 22 Des 2026):
//   Renungan = isi beranda (edisi hari ini, edisi sebelumnya, topik)
//   Menu     = daftar baris berikon (Arsip, Topik, Alkitab, Bacaan PB, Grup,
//              Tentang, Profil) + baris saklar Mode gelap + pil "Jadikan
//              aplikasi" + Admin khusus staf
// Tab yang terbuka dibaca dari URL `?tab=menu` (default "renungan"). Tabbar-nya
// ada di Header (TabKepala) — jangan menaruh tab kedua di sini.

type Tab = TabBeranda;

// Keterangan kecil di bawah tiap tombol dihapus 22 Des 2026 (perintah Jo):
// tombol = ikon + nama saja, tidak ada teks penjelasan.
const ITEM_MENU: { href: string; label: string; ikon: ReactNode }[] = [
  {
    href: "/arsip",
    label: "Arsip",
    ikon: (
      <>
        <rect x="3" y="4" width="18" height="4.4" rx="1.2" />
        <path d="M5.2 8.4v10.2a1.2 1.2 0 0 0 1.2 1.2h11.2a1.2 1.2 0 0 0 1.2-1.2V8.4" />
        <path d="M9.8 12.6h4.4" />
      </>
    ),
  },
  {
    href: "/topik",
    label: "Topik",
    ikon: (
      <>
        <path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3.4 13.4V3.4h10l7.2 7.2a2 2 0 0 1 0 2.8Z" />
        <circle cx="7.6" cy="7.6" r="1.3" fill="currentColor" stroke="none" />
      </>
    ),
  },
  {
    href: "/alkitab",
    label: "Alkitab",
    ikon: (
      <>
        <path d="M12 6.5C10.5 5.4 8.6 5 6 5H3v13h3c2.6 0 4.5.4 6 1.5 1.5-1.1 3.4-1.5 6-1.5h3V5h-3c-2.6 0-4.5.4-6 1.5Z" />
        <path d="M12 6.5V19" />
      </>
    ),
  },
  {
    href: "/bacaan-pb",
    label: "Bacaan PB",
    ikon: (
      <>
        <path d="M6.5 3.5h11a1.5 1.5 0 0 1 1.5 1.5v15.2a.6.6 0 0 1-.95.5L12 16.6l-6.05 4.1a.6.6 0 0 1-.95-.5V5a1.5 1.5 0 0 1 1.5-1.5Z" />
        <path d="M9.2 10.4l2 2 3.6-3.8" />
      </>
    ),
  },
  {
    href: "/grup",
    label: "Grup",
    ikon: (
      <>
        <circle cx="9" cy="8.4" r="3.1" />
        <path d="M2.8 19.4c.5-3 2.9-4.7 6.2-4.7s5.7 1.7 6.2 4.7" />
        <path d="M16.2 5.7a3 3 0 0 1 0 5.5" />
        <path d="M18.2 14.9c2 .6 3.1 2 3.4 4.5" />
      </>
    ),
  },
  {
    href: "/tentang",
    label: "Tentang",
    ikon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v6" />
        <path d="M12 7.6h.01" strokeWidth="2.6" />
      </>
    ),
  },
  {
    href: "/profil",
    label: "Profil",
    ikon: (
      <>
        <circle cx="12" cy="8.2" r="3.6" />
        <path d="M4.6 20c.6-3.6 3.6-5.6 7.4-5.6s6.8 2 7.4 5.6" />
      </>
    ),
  },
];

// Baris saklar Mode gelap/terang di tab Menu (usul 1, 22 Des 2026). Menulis
// localStorage "sate-tema" dan atribut data-tema di <html> — sama dengan
// TombolTema dan SKRIP_TEMA di layout, jadi pilihan tetap terbawa saat halaman
// dimuat ulang.
function TombolModeGelap() {
  const [gelap, setGelap] = useState(false);

  useEffect(() => {
    const baca = () => {
      const attr = document.documentElement.getAttribute("data-tema");
      if (attr === "gelap") setGelap(true);
      else if (attr === "terang") setGelap(false);
      else setGelap(window.matchMedia("(prefers-color-scheme: dark)").matches);
    };
    const t = setTimeout(baca, 0);
    return () => clearTimeout(t);
  }, []);

  function alih() {
    const berikut = gelap ? "terang" : "gelap";
    document.documentElement.setAttribute("data-tema", berikut);
    try {
      localStorage.setItem("sate-tema", berikut);
    } catch {
      // localStorage bisa diblokir (mode privat) — tampilan tetap berganti.
    }
    setGelap(!gelap);
  }

  const label = gelap ? "Mode terang" : "Mode gelap";

  return (
    <button
      type="button"
      onClick={alih}
      className="baris-menu baris-saklar"
      data-menu-bulat={label}
      aria-pressed={gelap}
      title={gelap ? "Kembali ke tampilan terang" : "Gelapkan tampilan"}
    >
      <span className="ikon-menu">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {gelap ? (
            <>
              <circle cx="12" cy="12" r="4.2" />
              <path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4 17 7M7 17l-1.6 1.6" />
            </>
          ) : (
            <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
          )}
        </svg>
      </span>
      <span className="label-menu">{label}</span>
      <span aria-hidden className="saklar">
        <span className="saklar-tombol" />
      </span>
    </button>
  );
}

export default function BerandaTab({
  renungan,
  tabAwal = "renungan",
}: {
  renungan: ReactNode;
  /** Tab dari URL yang diminta server (`?tab=menu`) — supaya HTML pertama sudah benar. */
  tabAwal?: Tab;
}) {
  const [tab, setTab] = useState<Tab>(tabAwal);
  const [staf, setStaf] = useState(false);

  // Tab mengikuti URL (`?tab=menu`) dan peristiwa dari TabKepala di kepala.
  useEffect(() => {
    const baca = (ev?: Event) => {
      const dariPeristiwa = ev instanceof CustomEvent && (ev.detail === "menu" || ev.detail === "renungan");
      setTab(dariPeristiwa ? (ev.detail as Tab) : bacaTabDariLokasi());
    };
    const t = setTimeout(() => baca(), 0);
    window.addEventListener(EV_TAB_BERANDA, baca);
    window.addEventListener("popstate", baca);
    return () => {
      clearTimeout(t);
      window.removeEventListener(EV_TAB_BERANDA, baca);
      window.removeEventListener("popstate", baca);
    };
  }, []);

  // Status staf dibaca di browser (server tidak menyentuh cookie).
  useEffect(() => {
    let batal = false;
    muatSesi().then((s) => {
      if (!batal) setStaf(s.staf);
    });
    return () => {
      batal = true;
    };
  }, []);

  return (
    <div>
      <div
        role="tabpanel"
        id="panel-renungan"
        aria-labelledby="tab-renungan"
        hidden={tab !== "renungan"}
      >
        {renungan}
      </div>

      <div
        role="tabpanel"
        id="panel-menu"
        aria-labelledby="tab-menu"
        hidden={tab !== "menu"}
      >
        <div className="menu-halaman mx-auto max-w-4xl px-4 pb-16 pt-4 sm:px-8 sm:pb-20 sm:pt-8">
          <div className="menu-kepala text-center">
            {/* h1 (bukan h2): di tab Menu tidak ada h1 lain yang terlihat
                (audit 22 Des 2026, R1) — kata tetap "Menu". */}
            <h1 className="judul-editorial text-[26px] text-plum sm:text-[32px] lg:text-[44px]">Menu</h1>
          </div>

          <div className="menu-kisi">
            <div className="daftar-menu" data-daftar-menu>
              {ITEM_MENU.map((m) => (
                <Link key={m.href} href={m.href} className="baris-menu" data-menu-bulat={m.label}>
                  <span className="ikon-menu">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      {m.ikon}
                    </svg>
                  </span>
                  <span className="label-menu">{m.label}</span>
                  <svg
                    className="panah-menu"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M9 6l6 6-6 6" />
                  </svg>
                </Link>
              ))}
            </div>

            <div className="menu-samping">
              <div className="daftar-menu daftar-menu-saklar">
                <TombolModeGelap />
              </div>

              {/* Kartu-pil "Jadikan aplikasi" — hanya tampil bila situs belum
                  berjalan sebagai aplikasi (komponen memutuskan sendiri). */}
              <TombolJadikanAplikasi />

              {staf && (
                <p className="mt-8 text-center lg:mt-5">
                  <Link
                    href="/admin"
                    data-tautan-admin
                    className="inline-flex min-h-11 items-center rounded-full px-4 text-[13.5px] font-semibold text-ungu-2 transition hover:bg-lavender hover:text-plum"
                  >
                    Admin
                  </Link>
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

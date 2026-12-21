"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { muatSesi } from "@/lib/sesi-klien";

// Dua tab beranda (mockup2, disetujui Jo 21 Des 2026):
//   Renungan = isi beranda (edisi hari ini, edisi sebelumnya, topik)
//   Menu     = 5 tombol bulat (Arsip, Topik, Alkitab, Grup, Tentang) + Admin khusus staf
// Label tab tanpa "Kiri/Kanan". Pilihan tidak disimpan — selalu mulai di "Renungan".

type Tab = "renungan" | "menu";

const ITEM_MENU: { href: string; label: string; ket: string; ikon: ReactNode }[] = [
  {
    href: "/arsip",
    label: "Arsip",
    ket: "Renungan edisi-edisi lama",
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
    ket: "Tema-tema bulanan",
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
    ket: "Baca Alkitab & dengarkan",
    ikon: (
      <>
        <path d="M12 6.5C10.5 5.4 8.6 5 6 5H3v13h3c2.6 0 4.5.4 6 1.5 1.5-1.1 3.4-1.5 6-1.5h3V5h-3c-2.6 0-4.5.4-6 1.5Z" />
        <path d="M12 6.5V19" />
      </>
    ),
  },
  {
    href: "/grup",
    label: "Grup",
    ket: "Papan baca bersama",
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
    ket: "Tentang Saat Teduh Palem",
    ikon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v6" />
        <path d="M12 7.6h.01" strokeWidth="2.6" />
      </>
    ),
  },
];

export default function BerandaTab({ renungan }: { renungan: ReactNode }) {
  const [tab, setTab] = useState<Tab>("renungan");
  const [staf, setStaf] = useState(false);
  const tombolRef = useRef<Record<Tab, HTMLButtonElement | null>>({
    renungan: null,
    menu: null,
  });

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

  function tombolPapan(e: KeyboardEvent<HTMLButtonElement>) {
    let berikut: Tab | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      berikut = tab === "renungan" ? "menu" : "renungan";
    } else if (e.key === "Home") {
      berikut = "renungan";
    } else if (e.key === "End") {
      berikut = "menu";
    }
    if (!berikut) return;
    e.preventDefault();
    setTab(berikut);
    tombolRef.current[berikut]?.focus();
  }

  return (
    <div>
      <div className="tab-sate-bar" role="tablist" aria-label="Pilih tampilan">
        <button
          type="button"
          role="tab"
          id="tab-renungan"
          ref={(el) => {
            tombolRef.current.renungan = el;
          }}
          aria-selected={tab === "renungan"}
          aria-controls="panel-renungan"
          tabIndex={tab === "renungan" ? 0 : -1}
          className="tab-sate"
          onClick={() => setTab("renungan")}
          onKeyDown={tombolPapan}
        >
          Renungan
        </button>
        <button
          type="button"
          role="tab"
          id="tab-menu"
          ref={(el) => {
            tombolRef.current.menu = el;
          }}
          aria-selected={tab === "menu"}
          aria-controls="panel-menu"
          tabIndex={tab === "menu" ? 0 : -1}
          className="tab-sate"
          onClick={() => setTab("menu")}
          onKeyDown={tombolPapan}
        >
          Menu
        </button>
      </div>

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
        <div className="mx-auto max-w-4xl px-4 pb-16 pt-4 sm:px-8 sm:pb-20 sm:pt-8">
          <div className="text-center">
            <h2 className="judul-editorial text-[26px] text-plum sm:text-[32px]">Menu</h2>
            <p className="mt-1 text-[13px] text-tinta-3 sm:text-[14.5px]">Pilih salah satu</p>
          </div>

          <div className="kisi-menu">
            {ITEM_MENU.map((m) => (
              <Link key={m.href} href={m.href} className="menu-bulat" data-menu-bulat={m.label}>
                <span className="c">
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
                <span className="t">{m.label}</span>
                <span className="d">{m.ket}</span>
              </Link>
            ))}
          </div>

          {staf && (
            <p className="mt-8 text-center">
              <Link
                href="/admin"
                data-tautan-admin
                className="inline-flex min-h-11 items-center rounded-full px-4 text-[13.5px] font-semibold text-ungu-2 transition hover:bg-lavender hover:text-plum"
              >
                Admin
              </Link>
            </p>
          )}

          <p className="petunjuk-menu">
            Kembali ke renungan: tekan tab <b>Renungan</b> di atas.
          </p>
        </div>
      </div>
    </div>
  );
}

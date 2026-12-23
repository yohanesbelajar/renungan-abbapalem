"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { muatSesi } from "@/lib/sesi-klien";
import { DAFTAR_KITAB } from "@/lib/daftar-alkitab";
import {
  cariPemicu,
  pecahRefleksi,
  pilihKitab,
  saringKitab,
  type Pemicu,
} from "@/lib/ayat-refleksi";
import TeksRefleksi from "@/components/TeksRefleksi";

const BATAS = 1000;

// Refleksi pribadi dimuat di browser (sesi + RLS), bukan diteruskan dari
// server — halaman edisi tetap bisa di-cache CDN.
export default function PanelRefleksi({
  devotionId,
  slug,
  judul,
  tanggal,
}: {
  devotionId: string;
  slug: string;
  judul: string;
  tanggal: string;
}) {
  const router = useRouter();
  const [isi, setIsi] = useState("");
  const [busy, setBusy] = useState(false);
  const [pesan, setPesan] = useState<string | null>(null);
  const [gagal, setGagal] = useState(false);
  // Saat kolom diklik, kotak tulis melebar hampir menutupi layar (mode menulis).
  // "Selip" (⌄) menutupnya kembali; isi tulisan tetap ada.
  const [melebar, setMelebar] = useState(false);
  // Saran kitab saat mengetik "/" (mis. "/mat" → Matius).
  const [pemicu, setPemicu] = useState<Pemicu | null>(null);
  const [pilihan, setPilihan] = useState(0);
  const refTulis = useRef<HTMLTextAreaElement | null>(null);
  const sudahDisunting = useRef(false);
  const kursorTertunda = useRef<number | null>(null);

  const saran = useMemo(
    () => (pemicu ? saringKitab(DAFTAR_KITAB, pemicu.kueri) : []),
    [pemicu],
  );
  const adaTautan = useMemo(
    () => pecahRefleksi(isi, DAFTAR_KITAB).some((b) => b.jenis === "tautan"),
    [isi],
  );

  // Kembalikan kursor ke sesudah nama kitab yang dipilih.
  useEffect(() => {
    const pos = kursorTertunda.current;
    if (pos === null) return;
    kursorTertunda.current = null;
    const el = refTulis.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    el.setSelectionRange(pos, pos);
  }, [isi]);

  useEffect(() => {
    let batal = false;
    (async () => {
      let masuk = false;
      try {
        masuk = (await muatSesi()).masuk;
      } catch {
        masuk = false;
      }
      if (batal || !masuk) return;
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user || batal) return;
      // Refleksi pribadi (patch supabase-patch-refleksi.sql). Kalau tabel
      // belum ada, kueri gagal diam-diam dan kotak refleksi kosong.
      const { data } = await supabase
        .from("refleksi")
        .select("isi")
        .eq("user_id", user.id)
        .eq("devotion_id", devotionId)
        .maybeSingle();
      if (batal || sudahDisunting.current) return;
      const isiTersimpan = (data?.isi as string | undefined) ?? "";
      if (isiTersimpan) {
        setIsi(isiTersimpan);
        setPesan("Refleksi tersimpan.");
      }
    })();
    return () => {
      batal = true;
    };
  }, [devotionId]);

  useEffect(() => {
    if (!melebar) return;
    // Kunci gulir latar supaya kotak tulis melebar penuh terlihat di layar
    const gulirLama = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const el = refTulis.current;
    if (el) {
      el.focus({ preventScroll: true });
      // kursor di ujung tulisan yang sudah ada
      const panjang = el.value.length;
      el.setSelectionRange(panjang, panjang);
    }
    const tekan = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMelebar(false);
    };
    window.addEventListener("keydown", tekan);
    return () => {
      document.body.style.overflow = gulirLama;
      window.removeEventListener("keydown", tekan);
    };
  }, [melebar]);

  function requireLogin() {
    router.push(`/masuk?next=${encodeURIComponent(window.location.pathname)}`);
  }

  // Ketuk/enter pada saran: "/..." diganti nama kitab lengkap + spasi.
  function pakaiSaran(nama: string) {
    if (!pemicu) return;
    const hasil = pilihKitab(isi, pemicu, nama);
    kursorTertunda.current = hasil.kursor;
    sudahDisunting.current = true;
    setIsi(hasil.teks);
    setPemicu(null);
    setPilihan(0);
    setPesan(null);
    setGagal(false);
  }

  function perbaruiPemicu(el: HTMLTextAreaElement) {
    setPemicu(cariPemicu(el.value, el.selectionStart ?? el.value.length));
    setPilihan(0);
  }

  async function simpan() {
    if (busy) return;
    const teks = isi.trim();
    if (!teks) {
      setGagal(true);
      setPesan("Tulis dulu refleksimu sebelum menyimpan.");
      return;
    }
    setBusy(true);
    setPesan(null);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setBusy(false);
      return requireLogin();
    }
    const { error } = await supabase
      .from("refleksi")
      .upsert(
        { devotion_id: devotionId, user_id: user.id, isi: teks },
        { onConflict: "devotion_id,user_id" }
      );
    setBusy(false);
    if (error) {
      setGagal(true);
      setPesan("Belum tersimpan — coba lagi sebentar.");
      return;
    }
    setGagal(false);
    setPesan("Refleksi tersimpan.");
  }

  async function bagikan() {
    const teks = isi.trim();
    const bagian = [`✧ ${judul} — ${tanggal}`];
    if (teks) bagian.push(teks);
    const tautan = `https://sate-alpalem.xyz/saat-teduh/${slug}`;
    bagian.push(tautan);
    const isiBagikan = `${bagian.join("\n\n")}`;
    const data: ShareData = { title: judul, text: isiBagikan };
    // Bagikan web: pakai pilihan aplikasi bawaan perangkat kalau tersedia
    // (termasuk teks doa/refleksi sekaligus tautannya); kalau tidak, salin tautan.
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share(data);
        return;
      } catch (e) {
        // Pengguna menutup lembar bagikan — bukan galat
        if ((e as { name?: string })?.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(isiBagikan);
      setGagal(false);
      setPesan("Teks & tautan disalin — tempel di aplikasi mana pun.");
    } catch {
      window.open(tautan, "_blank", "noopener,noreferrer");
    }
  }

  return (
    <section className="kartu refleksi-kartu mt-8" aria-labelledby="judul-refleksi">
      <h2 id="judul-refleksi" className="refleksi-judul">
        Apa yang kamu dapat hari ini?
      </h2>
      <p className="refleksi-sub">
        Hanya tersimpan untuk akunmu sendiri.
      </p>

      <div className={`refleksi-wadah${melebar ? " refleksi-wadah-buka" : ""}`}>
        <div
          className="refleksi-wadah-dalam"
          onMouseDown={(e) => {
            // klik/tap di luar kotak putih = kecilkan kembali
            if (e.target === e.currentTarget) setMelebar(false);
          }}
        >
          {melebar && (
            <div className="refleksi-kepala-selip">
              <button
                type="button"
                className="refleksi-selip-btn"
                onClick={() => setMelebar(false)}
                aria-label="Kecilkan kolom tulisan"
              >
                <svg aria-hidden viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 8l5 5 5-5" />
                </svg>
                <span>Selip</span>
              </button>
            </div>
          )}
          <textarea
            ref={refTulis}
            className="refleksi-tulis"
            value={isi}
            maxLength={BATAS}
            rows={4}
            onFocus={() => {
              if (!melebar) setMelebar(true);
            }}
            onChange={(e) => {
              sudahDisunting.current = true;
              setIsi(e.target.value);
              setPesan(null);
              setGagal(false);
              perbaruiPemicu(e.target);
            }}
            onSelect={(e) => perbaruiPemicu(e.currentTarget)}
            onKeyDown={(e) => {
              if (!pemicu || saran.length === 0) return;
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setPilihan((p) => (p + 1) % saran.length);
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setPilihan((p) => (p - 1 + saran.length) % saran.length);
              } else if (e.key === "Enter" || e.key === "Tab") {
                e.preventDefault();
                pakaiSaran(saran[Math.min(pilihan, saran.length - 1)].nama);
              } else if (e.key === "Escape") {
                e.preventDefault();
                e.stopPropagation();
                setPemicu(null);
              }
            }}
            placeholder="Satu kalimat atau satu paragraf — apa yang mengena hari ini…"
            aria-describedby="hitung-refleksi"
            aria-expanded={melebar}
          />
          {pemicu && saran.length > 0 && (
            <ul className="refleksi-saran" role="listbox" aria-label="Saran kitab">
              {saran.map((k, i) => (
                <li
                  key={k.kode}
                  role="option"
                  aria-selected={i === Math.min(pilihan, saran.length - 1)}
                >
                  <button
                    type="button"
                    tabIndex={-1}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => pakaiSaran(k.nama)}
                  >
                    {k.nama}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p id="hitung-refleksi" className="refleksi-hitung">
            {isi.length}/{BATAS}
          </p>
          {adaTautan && (
            <div className="refleksi-pratinjau">
              <p className="refleksi-pratinjau-label">Pratinjau</p>
              <TeksRefleksi
                teks={isi}
                daftar={DAFTAR_KITAB}
                className="refleksi-pratinjau-isi"
              />
            </div>
          )}
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2.5">
        <button
          onClick={simpan}
          disabled={busy}
          className="btn btn-sm btn-utama"
        >
          <span>{busy ? "Menyimpan…" : "Simpan"}</span>
        </button>
        <button onClick={bagikan} className="btn btn-sm btn-sekunder">
          <svg
            aria-hidden
            viewBox="0 0 20 20"
            width="15"
            height="15"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M10 13V3.2M6.2 6.8 10 3l3.8 3.8" />
            <path d="M4 10.6V15a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-4.4" />
          </svg>
          <span>Bagikan</span>
        </button>
      </div>

      {pesan && (
        <p
          className={`refleksi-pesan ${gagal ? "refleksi-pesan-gagal" : "refleksi-pesan-ok"}`}
          role="status"
        >
          {!gagal && (
            <svg
              aria-hidden
              viewBox="0 0 20 20"
              width="14"
              height="14"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 10.6l3.9 3.9 8.1-8.6" />
            </svg>
          )}
          <span>{pesan}</span>
        </p>
      )}
    </section>
  );
}

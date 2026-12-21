// Pencatat kunjungan: satu tembakan ringan setelah halaman tampil, sekali per
// pengunjung per hari.
//
// Identitas pengunjung (satu orang = satu id, walau pindah perangkat atau
// membersihkan penanda browser):
// - kalau sedang masuk akun: id = "u-<user id>" — dibaca dari sesi Supabase
//   yang sudah ada di browser, jadi orang yang sama tetap satu walau
//   localStorage/cookie-nya hilang atau dia berganti HP,
// - kalau belum masuk: id disimpan di cookie (30 hari) DAN localStorage — jadi
//   membersihkan data browser tidak seketika membuat orang yang sama terhitung
//   dua kali. Tanpa keduanya: uuid baru.
// Server tetap dedup lewat nama berkas, jadi tembakan ganda tidak menggandakan
// angka.

"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

const KUNCI = "sate-pengunjung-tercatat";
const KUE = "sate_pid";
const UMUR_KUE = 60 * 60 * 24 * 30; // 30 hari
const SAH = /^[A-Za-z0-9-]{8,64}$/;

function bacaKue(): string | null {
  try {
    const cocok = new RegExp(`(?:^|;\\s*)${KUE}=([^;]+)`).exec(document.cookie);
    const v = cocok ? decodeURIComponent(cocok[1]) : null;
    return v && SAH.test(v) ? v : null;
  } catch {
    return null;
  }
}

function tulisKue(v: string) {
  try {
    document.cookie = `${KUE}=${encodeURIComponent(v)}; Max-Age=${UMUR_KUE}; Path=/; SameSite=Lax${
      location.protocol === "https:" ? "; Secure" : ""
    }`;
  } catch {
    // tanpa cookie pun pencatat tetap jalan
  }
}

/** Id perangkat (tamu): cookie dulu, lalu localStorage, baru uuid baru. */
function idTamu(): string | null {
  try {
    const kue = bacaKue();
    if (kue) {
      try {
        localStorage.setItem("sate-pengunjung-id", kue);
      } catch {
        // storage diblokir — cookie sudah cukup
      }
      return kue;
    }
    const lama = localStorage.getItem("sate-pengunjung-id");
    if (lama && SAH.test(lama)) {
      tulisKue(lama);
      return lama;
    }
    const baru =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem("sate-pengunjung-id", baru);
    tulisKue(baru);
    return baru;
  } catch {
    return null;
  }
}

/** Id pengunjung: akun yang sedang masuk menang atas id perangkat. */
async function idPengunjung(): Promise<string | null> {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const akun = user?.id ? `u-${user.id}` : "";
    if (akun && SAH.test(akun)) return akun;
  } catch {
    // sesi gagal dibaca → hitung sebagai tamu
  }
  return idTamu();
}

export default function PencatatKunjungan() {
  useEffect(() => {
    let batal = false;

    const jalan = async () => {
      if (batal) return;
      try {
        // Halaman panel admin & auth tidak dihitung — angka = pembaca, bukan staf.
        if (/^\/(admin|masuk|daftar|auth)/.test(window.location.pathname)) return;
        const id = await idPengunjung();
        if (!id || batal) return;
        const cap = new Intl.DateTimeFormat("en-CA", {
          timeZone: "Asia/Jakarta",
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        }).format(new Date());
        if (localStorage.getItem(`${KUNCI}:${id}`) === cap) return;
        const kirim = () => {
          fetch("/api/kunjungan", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id }),
            keepalive: true,
          })
            .then((r) => {
              if (r.ok) {
                try {
                  localStorage.setItem(`${KUNCI}:${id}`, cap);
                } catch {
                  // penanda tidak tersimpan — server tetap dedup per nama berkas
                }
              }
            })
            .catch(() => {});
        };
        if ("requestIdleCallback" in window) {
          (window as unknown as { requestIdleCallback: (f: () => void, o?: { timeout: number }) => void })
            .requestIdleCallback(kirim, { timeout: 3000 });
        } else {
          setTimeout(kirim, 1200);
        }
      } catch {
        // pencatat tidak boleh mengganggu pengunjung
      }
    };
    if (document.readyState === "complete") void jalan();
    else window.addEventListener("load", () => void jalan(), { once: true });
    return () => {
      batal = true;
    };
  }, []);

  return null;
}

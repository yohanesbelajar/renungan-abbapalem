// Keadaan tab Renungan | Menu di beranda — sumbernya URL `?tab=menu`
// (perintah Jo 21 Des 2026: tab pindah ke kepala dan tampil di semua halaman).
// Tab di kepala (TabKepala) dan panel di beranda (BerandaTab) berbagi berkas ini
// supaya keduanya tahu tab mana yang sedang terbuka tanpa saling mengimpor.

export type TabBeranda = "renungan" | "menu";

/** Nama peristiwa window: dikirim saat tab diganti di beranda (tanpa pindah halaman). */
export const EV_TAB_BERANDA = "sate:tab-beranda";

/** Baca tab dari URL saat ini. Tanpa `tab=menu` → "renungan" (default). */
export function bacaTabDariLokasi(): TabBeranda {
  if (typeof window === "undefined") return "renungan";
  try {
    return new URLSearchParams(window.location.search).get("tab") === "menu" ? "menu" : "renungan";
  } catch {
    return "renungan";
  }
}

/** Umumkan perubahan tab ke komponen lain di halaman yang sama. */
export function beritahuTab(tab: TabBeranda) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<TabBeranda>(EV_TAB_BERANDA, { detail: tab }));
}

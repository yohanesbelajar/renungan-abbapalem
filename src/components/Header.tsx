import HeaderAkun from "./HeaderAkun";
import TabKepala from "./TabKepala";

// Kepala bersih (perintah Jo 21 Des 2026): tanpa logo rumah, tanpa tulisan
// "Saat Teduh · Palem", tanpa tombol ☰, tanpa figur Santa.
// Kiri: tab Renungan | Menu (pengganti icon home, tampil di SEMUA halaman,
// sticky karena kepala ini sticky). Kanan: tombol masuk (Masuk/Profil).
// Kepala hanya boleh memuat 2 menu utama — Renungan dan Menu;
// "Profil" di kanan hanyalah tombol masuk/keluar akun saat belum masuk.
// Tombol tema di kepala dilepas — Mode gelap/terang kini tombol bulat di tab Menu.
// Header SENGAJA tidak menyentuh cookie/sesi — status login dibaca di browser.
export default function Header() {
  return (
    <header className="header-sate sticky top-0 z-40 border-b border-garis-tipis bg-cream/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-2 px-4">
        <span className="min-w-[76px]" aria-hidden="true" />
        <TabKepala />
        <HeaderAkun />
      </div>
    </header>
  );
}

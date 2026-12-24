import HeaderAkun from "./HeaderAkun";
import TabKepala from "./TabKepala";

// Kepala bersih (perintah Jo 21 Des 2026), tafsir A — tab gaya Chrome di puncak
// layar (mockup tinjau-tab-chrome, "Bagus. Laksanakan"):
//   Baris 1: strip tab selebar layar berisi 2 tab (Renungan | Menu), masing-
//            masing selebar separuh; tab aktif memakai latar isi halaman.
//   Tombol Masuk/akun DIPINDAH Jo 25 Des 2026: dulu berdiri sendiri di baris
//   tipis di bawah strip — sekarang menempel di ujung kanan strip tab, sejajar
//   dengan tab, tanpa baris tambahan. Kalau sudah masuk, ruang kanan kosong
//   (tab tetap dua kolom sama lebar, digeser agar tidak bertumpuk).
// Tanpa logo rumah, tanpa tulisan "Saat Teduh · Palem", tanpa tombol ☰, tanpa
// figur Santa. Tombol tema di kepala dilepas — Mode gelap di tab Menu.
// Header SENGAJA tidak menyentuh cookie/sesi — status login dibaca di browser.
export default function Header() {
  return (
    <header className="header-sate sticky top-0 z-40">
      <div className="tabstrip">
        <TabKepala />
        <div className="akun-strip">
          <HeaderAkun />
        </div>
      </div>
    </header>
  );
}

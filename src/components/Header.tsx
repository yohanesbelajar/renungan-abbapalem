import HeaderAkun from "./HeaderAkun";
import TabKepala from "./TabKepala";

// Kepala bersih (perintah Jo 21 Des 2026), kini bertafsir A — tab gaya Chrome
// di puncak layar (mockup tiinjau-tab-chrome, "Bagus. Laksanakan"):
//   Baris 1: strip tab selebar layar berisi 2 tab (Renungan | Menu), masing-
//            masing selebar separuh; tab aktif memakai latar isi halaman.
//   Baris 2: baris tipis rata kanan untuk tombol Masuk/akun — supaya tidak
//            bertumpuk dengan tab dan tab tidak menyempit di HP 360 px.
// Tanpa logo rumah, tanpa tulisan "Saat Teduh · Palem", tanpa tombol ☰, tanpa
// figur Santa. Tombol tema di kepala dilepas — Mode gelap di tab Menu.
// Header SENGAJA tidak menyentuh cookie/sesi — status login dibaca di browser.
export default function Header() {
  return (
    <header className="header-sate sticky top-0 z-40">
      <div className="tabstrip">
        <TabKepala />
      </div>
      <div className="bar-akun">
        <div className="mx-auto flex h-11 max-w-5xl items-center justify-end px-3">
          <HeaderAkun />
        </div>
      </div>
    </header>
  );
}

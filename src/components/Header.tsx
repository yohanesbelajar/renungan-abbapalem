import HeaderAkun from "./HeaderAkun";
import TombolTema from "./TombolTema";

// Kepala bersih (perintah Jo 21 Des 2026): tanpa logo rumah, tanpa tulisan
// "Saat Teduh · Palem", tanpa tombol ☰ — dan tanpa figur Santa (Jo minta kepala
// tanpa logo; figur bundar di kepala dibaca sebagai logo). Musik Natal tetap
// ada lewat DekorasiNatal/komponennya kalau diperlukan.
// Tautan Arsip/Topik/Alkitab/Grup/Tentang pindah ke tab Menu di beranda.
// Header SENGAJA tidak menyentuh cookie/sesi — status login dibaca di browser.
export default function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-garis-tipis bg-cream/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-end gap-1.5 px-4">
        <TombolTema />
        <HeaderAkun />
      </div>
    </header>
  );
}

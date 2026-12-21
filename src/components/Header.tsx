import HeaderAkun from "./HeaderAkun";
import TombolTema from "./TombolTema";
import TombolMusikNatal from "./natal/TombolMusikNatal";

// Kepala bersih (perintah Jo 21 Des 2026): tanpa logo rumah, tanpa tulisan
// "Saat Teduh · Palem", tanpa tombol ☰. Tautan Arsip/Topik/Alkitab/Grup/Tentang
// pindah ke tab Menu di beranda. Yang tersisa di kanan: musik Natal (musimnya),
// tombol tema, tombol akun/Masuk.
// Header ini SENGAJA tidak menyentuh cookie/sesi — status login dibaca di
// browser oleh HeaderAkun (lihat lib/sesi-klien.ts).
export default function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-garis-tipis bg-cream/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-end gap-1.5 px-4">
        <TombolMusikNatal />
        <TombolTema />
        <HeaderAkun />
      </div>
    </header>
  );
}

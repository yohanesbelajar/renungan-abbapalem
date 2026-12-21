export default function Footer() {
  return (
    <footer className="kaki-pendar border-t border-garis-tipis bg-[linear-gradient(180deg,#f8f2e9_0%,#f3ecf8_100%)]">
      <div className="mx-auto flex max-w-5xl flex-col gap-1.5 px-4 py-6 text-[12.5px] text-tinta-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <p>Alkitab dikutip dari ALKITAB (TB) © LAI 1974.</p>
        <p className="kredit-natal">
          Musik Natal: "Jingle Bells (Calm)" Kevin MacLeod (incompetech.com) — CC BY 3.0.
        </p>
        <p>© {new Date().getFullYear()} Abbalove Palem</p>
      </div>
    </footer>
  );
}

// Dekorasi Natal — varian A (garland penuh + ornamen menggantung + pita).
// Aktif 1–30 Desember lewat saklar musim di layout.tsx (html[data-musim="natal"]).
// Murni hiasan: pointer-events-none, aria-hidden — tidak pernah menahan klik
// atau menutupi teks (ornamen hanya di sisi; kolom teks ada di tengah).

const ORNAMEN: Array<{ x: string; tali: number; warna: string; ukuran: number }> = [
  { x: "6%", tali: 50, warna: "#b3261e", ukuran: 50 },
  { x: "12%", tali: 86, warna: "#c9a227", ukuran: 44 },
  { x: "18%", tali: 64, warna: "#2f6b46", ukuran: 48 },
  { x: "82%", tali: 64, warna: "#b3261e", ukuran: 48 },
  { x: "88%", tali: 86, warna: "#2f6b46", ukuran: 44 },
  { x: "94%", tali: 50, warna: "#c9a227", ukuran: 50 },
];

function Ranting({ balik = false }: { balik?: boolean }) {
  return (
    <svg
      viewBox="0 0 120 90"
      width={170}
      height={128}
      aria-hidden="true"
      style={{ transform: balik ? "scaleX(-1)" : undefined }}
    >
      <g fill="none" stroke="#2f6b46" strokeWidth="2.6" strokeLinecap="round">
        <path d="M8 82 C 40 62, 72 40, 112 14" />
        <path d="M28 70 L 20 50 M28 70 L 44 60 M44 58 L 36 38 M44 58 L 60 50 M62 46 L 54 26 M62 46 L 78 40 M82 33 L 74 14 M82 33 L 98 30" />
      </g>
      <g fill="#b3261e">
        <circle cx="52" cy="52" r="4" />
        <circle cx="70" cy="40" r="4" />
        <circle cx="88" cy="27" r="4" />
      </g>
    </svg>
  );
}

function Bola({ warna, ukuran }: { warna: string; ukuran: number }) {
  return (
    <svg
      viewBox="0 0 40 64"
      width={ukuran}
      height={Math.round(ukuran * 1.6)}
      aria-hidden="true"
    >
      <line x1="20" y1="0" x2="20" y2="14" stroke="#b98a2e" strokeWidth="1.4" />
      <rect x="16" y="12" width="8" height="6" rx="1.5" fill="#b98a2e" />
      <circle cx="20" cy="38" r="18" fill={warna} />
      <path
        d="M10 30 A 14 14 0 0 1 20 22"
        stroke="rgba(255,255,255,.6)"
        strokeWidth="2.6"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function DekorasiNatal() {
  return (
    <div aria-hidden="true" className="natal-layer">
      <div className="natal-garland" />
      <div className="natal-kerucut natal-kiri">
        <Ranting />
      </div>
      <div className="natal-kerucut natal-kanan">
        <Ranting balik />
      </div>
      <div className="natal-gantung">
        {ORNAMEN.map((o, i) => (
          <div key={i} style={{ left: o.x }}>
            <span className="natal-tali" style={{ height: o.tali }} />
            <Bola warna={o.warna} ukuran={o.ukuran} />
          </div>
        ))}
      </div>
    </div>
  );
}

// Pita "Selamat Natal" — disisipkan alur teks (bukan menimpa), jadi aman
// di lebar berapa pun. Tampil hanya saat musim Natal.
export function PitaNatal() {
  return <span className="natal-pita">Selamat Natal</span>;
}

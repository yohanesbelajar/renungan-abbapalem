import Link from "next/link";
import { formatTanggalID } from "@/lib/dates";
import type { DevotionCard } from "@/lib/types";

export default function DevotionCardItem({
  d,
  unggulan = false,
  tingkat = 3,
}: {
  d: DevotionCard;
  unggulan?: boolean;
  /** 3 di daftar yang punya h2 grup (/arsip); 2 di halaman yang hanya punya
      h1 di atasnya (/topik/[slug]) supaya heading tidak melompat H1→H3. */
  tingkat?: 2 | 3;
}) {
  const Judul = tingkat === 2 ? "h2" : "h3";
  return (
    <article className="kartu kartu-naik kartu-renungan relative flex h-full flex-col">
      <div className="flex items-center justify-between gap-3">
        <p className="label-kecil tgl-kartu">
          {formatTanggalID(d.devotion_date)}
        </p>
        {d.theme && (
          <Link
            href={`/arsip?tema=${encodeURIComponent(d.theme)}`}
            className="relative z-10 inline-flex min-h-11 max-w-[62%] items-center gap-1.5 rounded-full bg-lavender px-3 py-1 text-[12.5px] font-semibold tracking-[0.02em] text-ungu-2 transition hover:bg-ungu hover:text-white"
            title={d.theme}
          >
            <span aria-hidden className="mt-px h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-70" />
            <span className="min-w-0 text-left">{d.theme}</span>
          </Link>
        )}
      </div>

      <Judul
        className={`judul-rapat-sm judul-kartu mt-3 text-plum ${
          unggulan ? "text-[22px] sm:text-[26px]" : "text-[19px]"
        }`}
      >
        {/* after:absolute inset-0: seluruh kartu membuka isi saat teduh */}
        <Link
          href={`/saat-teduh/${d.slug}`}
          className="line-clamp-3 after:absolute after:inset-0 after:content-[''] transition-colors hover:text-ungu"
          title={d.title}
        >
          {d.title}
        </Link>
      </Judul>

      {/* Potongan isi (summary) tidak ditampilkan di kartu mana pun —
          permintaan Jo 12 Nov 2026: daftar hanya tanggal + tema + judul + hati. */}

      <div className="kaki-kartu">
        <p className="hati-nilai">
          <span aria-hidden className="hati-kartu text-[13px]">
            ♥
          </span>
          {d.hearts_count}
        </p>
        <svg
          aria-hidden
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="panah-kartu"
        >
          <path d="M3 8h10M9 4l4 4-4 4" />
        </svg>
      </div>
    </article>
  );
}

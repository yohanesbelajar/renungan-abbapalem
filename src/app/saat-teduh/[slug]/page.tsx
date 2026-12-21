import { notFound } from "next/navigation";
import Link from "next/link";
import { formatTanggalID } from "@/lib/dates";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import DevotionActions from "@/components/DevotionActions";
import PanelRefleksi from "@/components/PanelRefleksi";
import IsiTeduh from "@/components/IsiTeduh";
import PemutarAudio from "@/components/PemutarAudio";
import { audioUntuk, urlAudio } from "@/lib/audio";
import { edisiLengkap } from "@/lib/edisi";
import type { DevotionCard } from "@/lib/types";

const BULAN_ID = ["", "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

function kepalaEdisi(iso: string): string {
  return `EDISI ${BULAN_ID[parseInt(iso.slice(5, 7))].toUpperCase()} ${iso.slice(0, 4)}`;
}

function tanggalPanjang(iso: string): string {
  const d = new Date(`${iso}T00:00:00+07:00`);
  const hari = new Intl.DateTimeFormat("id-ID", { weekday: "long", timeZone: "Asia/Jakarta" }).format(d);
  return `${hari}, ${new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" }).format(d)}`;
}


export const dynamic = "force-dynamic";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("devotions")
    .select("title, summary, devotion_date, theme")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  if (!data) return {};
  const url = `/saat-teduh/${slug}`;
  return {
    title: data.title,
    description: data.summary || undefined,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      url,
      title: data.title,
      description: data.summary || undefined,
      publishedTime: `${data.devotion_date}T00:05:00+07:00`,
    },
    twitter: { card: "summary_large_image", title: data.title, description: data.summary || undefined },
  };
}

export default async function DevotionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const lengkap = await edisiLengkap(slug);
  if (!lengkap) notFound();
  const { d, prev, next, related } = lengkap;
  const audio = await audioUntuk(d.slug);

  // Bagian pribadi (heart/selesai) tetap dibaca langsung dari sesi pengunjung.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  let hearted = false;
  let completed = false;
  let refleksiIsi = "";
  if (user) {
    const [fav, prog, refl] = await Promise.all([
      supabase
        .from("favorites")
        .select("devotion_id")
        .eq("user_id", user.id)
        .eq("devotion_id", d.id)
        .maybeSingle(),
      supabase
        .from("reading_progress")
        .select("devotion_id")
        .eq("user_id", user.id)
        .eq("devotion_id", d.id)
        .maybeSingle(),
      // Refleksi pribadi (patch supabase-patch-refleksi.sql). Kalau tabel
      // belum ada, kueri gagal diam-diam dan kotak refleksi kosong.
      supabase
        .from("refleksi")
        .select("isi")
        .eq("user_id", user.id)
        .eq("devotion_id", d.id)
        .maybeSingle(),
    ]);
    hearted = !!fav.data;
    completed = !!prog.data;
    refleksiIsi = (refl.data?.isi as string | undefined) ?? "";
  }

  const menit = (() => {
    const kata = d.body.replace(/<[^>]+>/g, " ").trim().split(/\s+/).filter(Boolean).length;
    return Math.max(2, Math.round(kata / 180));
  })();

  return (
    <div
      className="mx-auto max-w-2xl px-4 py-10 sm:py-14"
      data-edisi-terkini={d.devotion_date}
    >
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-[13px] text-tinta-3" aria-label="Breadcrumb">
        <Link href="/" className="inline-flex min-h-11 items-center transition hover:text-ungu">
          Beranda
        </Link>
        <span aria-hidden>›</span>
        <Link href="/arsip" className="inline-flex min-h-11 items-center transition hover:text-ungu">
          Arsip
        </Link>
      </nav>

      {/* Folio edisi: garis koran + edisi · tanggal · waktu baca, tema di kanan.
          Menggantikan pil "EDISI …" dan pil tema bertitik (dipilih Jo 6 Des 2026). */}
      <div className="a-folio mt-6">
        <span>
          <span className="a-bintang" aria-hidden>
            ✧
          </span>{" "}
          {kepalaEdisi(d.devotion_date)}
        </span>
        <span className="a-titik" aria-hidden>
          ·
        </span>
        <span>{tanggalPanjang(d.devotion_date)}</span>
        <span className="a-titik" aria-hidden>
          ·
        </span>
        <span>±{menit} menit baca</span>
        {d.theme && (
          <Link href={`/arsip?tema=${encodeURIComponent(d.theme)}`} className="a-tema">
            {d.theme}
          </Link>
        )}
      </div>

      <h1 className="judul-editorial mt-4 max-w-[23ch] text-[31px] text-plum sm:text-[46px]">
        {d.title}
      </h1>

      {audio && (
        <PemutarAudio
          slug={d.slug}
          judul={d.title}
          src={urlAudio(audio.berkas)}
          durasi={audio.durasi}
        />
      )}

      {/* Isi saat teduh: HTML editor Tiptap atau teks polos lama, rujukan ayat
          di dalamnya otomatis menjadi tautan pembuka ayat. */}
      <IsiTeduh isi={d.body} />

      <div className="a-tamat" aria-hidden>
        ✦
      </div>
      <p className="a-kolofon">Dept. Pengajaran Abbalove Palem</p>

      {/* Aksi */}
      <DevotionActions
        devotionId={d.id}
        heartsCount={d.hearts_count}
        initialHearted={hearted}
        initialCompleted={completed}
        loggedIn={!!user}
      />

      {/* Panen refleksi: catatan pribadi + bagikan ke WhatsApp */}
      <PanelRefleksi
        devotionId={d.id}
        slug={d.slug}
        judul={d.title}
        tanggal={tanggalPanjang(d.devotion_date)}
        initialIsi={refleksiIsi}
        loggedIn={!!user}
      />

      {/* Navigasi sebelum/berikutnya */}
      <nav className="nav-edisi mt-12 grid gap-3 pt-5 text-[14px] sm:grid-cols-2">
        {prev ? (
          <Link href={`/saat-teduh/${prev.slug}`} className="group edisi-taut">
            <span className="label-kecil text-tinta-3">← Sebelumnya</span>
            <span className="mt-1.5 block leading-snug transition group-hover:text-ungu">
              {prev.title}
            </span>
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link href={`/saat-teduh/${next.slug}`} className="group edisi-taut text-right">
            <span className="label-kecil text-tinta-3">Berikutnya →</span>
            <span className="mt-1.5 block leading-snug transition group-hover:text-ungu">
              {next.title}
            </span>
          </Link>
        ) : (
          <span />
        )}
      </nav>

      {/* Terkait */}
      {related && related.length > 0 && (
        <section className="mt-12">
          <div className="flex items-end justify-between gap-3">
            <h2 className="judul-editorial text-[22px] text-plum">
              Saat teduh terkait
            </h2>
            <Link href="/arsip" className="inline-flex min-h-11 items-center text-[13.5px] font-semibold text-ungu hover:underline">
              Semua arsip
            </Link>
          </div>
          <ul className="ledger-edisi mt-4">
            {related.map((r: DevotionCard) => (
              <li key={r.slug}>
                <Link href={`/saat-teduh/${r.slug}`}>
                  <span className="tgl">{formatTanggalID(r.devotion_date)}</span>
                  <span className="jd">{r.title}</span>
                  <span className="tema">{r.theme}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

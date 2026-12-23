import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { formatTanggalID } from "@/lib/dates";
import LogoutButton from "@/components/LogoutButton";
import AturUsername from "@/components/AturUsername";
import SaklarPbGrup from "@/components/profil/SaklarPbGrup";
import TeksRefleksi from "@/components/TeksRefleksi";
import { DAFTAR_KITAB } from "@/lib/daftar-alkitab";


export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Profil",
  description: "Perjalanan bacaan Anda di Abbalove Palem — Saat Teduh.",
};

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/masuk?next=/profil");

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, username, email, role")
    .eq("id", user.id)
    .single();

  const { count: completedCount } = await supabase
    .from("reading_progress")
    .select("devotion_id", { count: "exact", head: true })
    .eq("user_id", user.id);

  const { count: heartCount } = await supabase
    .from("favorites")
    .select("devotion_id", { count: "exact", head: true })
    .eq("user_id", user.id);

  const { data: history } = await supabase
    .from("reading_progress")
    .select(
      "completed_at, devotions (slug, title, devotion_date)"
    )
    .eq("user_id", user.id)
    .order("completed_at", { ascending: false })
    .limit(50);

  // Refleksi pribadi (patch supabase-patch-refleksi.sql). Kalau tabel belum
  // ada, kueri gagal diam-diam dan bagian refleksi tidak tampil.
  const { data: refleksi } = await supabase
    .from("refleksi")
    .select("dibuat, isi, devotions (slug, title, devotion_date)")
    .eq("user_id", user.id)
    .order("dibuat", { ascending: false })
    .limit(50);

  // Saklar Bacaan PB di grup (patch supabase-patch-pb-grup.sql). Kalau tabel
  // belum ada, bagian ini tidak ditampilkan sama sekali.
  const { data: visibilitas, error: galatVisibilitas } = await supabase
    .from("pb_visibilitas")
    .select("tampil")
    .eq("user_id", user.id)
    .maybeSingle();

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Perjalanan Saya</h1>
          <p className="mt-1 text-sm text-slate-500">
            {profile?.username ? `@${profile.username}` : profile?.display_name} · {profile?.email} ·{" "}
            <strong className="font-semibold text-tinta-2">
              {profile?.role === "member"
                ? "Anggota"
                : profile?.role === "editor"
                  ? "Editor"
                  : profile?.role === "superadmin"
                    ? "Super Admin"
                    : "Admin"}
            </strong>
          </p>
        </div>
        <LogoutButton />
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3">
        <div className="rounded-lg border border-slate-200 p-4 text-center">
          <p className="text-3xl font-bold text-[#9B3F76]">{completedCount ?? 0}</p>
          <p className="mt-1 text-sm text-slate-600">Saat Teduh selesai dibaca</p>
        </div>
        <div className="rounded-lg border border-slate-200 p-4 text-center">
          <p className="text-3xl font-bold text-[#B4433E]">{heartCount ?? 0}</p>
          <p className="mt-1 text-sm text-slate-600">Suka diberikan</p>
        </div>
      </div>

      <AturUsername awal={profile?.username ?? ""} />

      {!galatVisibilitas && (
        <>
          <h2 className="mt-10 text-lg font-semibold text-slate-700">Bacaan PB 2027</h2>
          <SaklarPbGrup awal={visibilitas?.tampil ?? true} />
        </>
      )}

      <h2 className="mt-10 text-lg font-semibold text-slate-700">
        Riwayat bacaan selesai
      </h2>
      {history && history.length > 0 ? (
        <ul className="mt-3 divide-y divide-slate-100">
          {history.map((h) => {
            const d = h.devotions as unknown as {
              slug: string;
              title: string;
              devotion_date: string;
            };
            return (
              <li key={d.slug} className="flex items-center justify-between py-3">
                <Link href={`/saat-teduh/${d.slug}`} className="hover:text-[#9B3F76]">
                  {d.title}
                </Link>
                <span className="text-xs text-slate-500">
                  {formatTanggalID(d.devotion_date)}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-slate-500">
          Belum ada saat teduh yang ditandai selesai. Baca saat teduh lalu tekan
          “Selesai membaca”.
        </p>
      )}

      {refleksi && refleksi.length > 0 && (
        <>
          <h2 className="mt-10 text-lg font-semibold text-slate-700">
            Refleksi saya
          </h2>
          <ul className="mt-3 divide-y divide-slate-100">
            {refleksi.map((r) => {
              const d = r.devotions as unknown as {
                slug: string;
                title: string;
                devotion_date: string;
              };
              return (
                <li key={d.slug} className="py-3">
                  <div className="flex items-center justify-between gap-3">
                    <Link href={`/saat-teduh/${d.slug}`} className="hover:text-[#9B3F76]">
                      {d.title}
                    </Link>
                    <span className="text-xs text-slate-500">
                      {formatTanggalID(d.devotion_date)}
                    </span>
                  </div>
                  <TeksRefleksi
                    teks={r.isi as string}
                    daftar={DAFTAR_KITAB}
                    className="mt-1 whitespace-pre-line text-sm text-slate-600"
                  />
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

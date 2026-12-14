// Kartu gambar (PNG, 1080×1080) laporan bacaan satu grup — untuk dibagikan ke WhatsApp.
// Hanya anggota grup yang sedang masuk yang bisa mengambilnya.
import { createClient } from "@/lib/supabase/server";
import { kartuGrup } from "@/lib/og";
import type { BarisKomunitas } from "@/app/grup/page";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const TANGGAL = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return new Response("Masuk dulu untuk melihat laporan grup.", { status: 401 });
  }

  const { data, error } = await supabase.rpc("komunitas_progres");
  if (error) {
    return new Response(`Gagal memuat grup: ${error.message}`, { status: 500 });
  }

  const anggota = ((data ?? []) as BarisKomunitas[]).filter((b) => b.grup_id === id);
  if (anggota.length === 0) {
    return new Response("Grup tidak ditemukan.", { status: 404 });
  }

  const urut = [...anggota].sort((a, b) => {
    const bobot = (p: string) => (p === "owner" ? 0 : p === "admin" ? 1 : 2);
    return bobot(a.peran) - bobot(b.peran) || (b.streak ?? 0) - (a.streak ?? 0);
  });

  return kartuGrup({
    namaGrup: anggota[0].grup_nama,
    tanggal: TANGGAL.format(new Date()),
    anggota: urut.map((a) => ({
      nama: a.nama,
      hari_ini: a.hari_ini,
      streak: a.streak ?? 0,
      minggu: a.minggu ?? undefined,
    })),
  });
}

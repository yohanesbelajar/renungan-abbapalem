// Penyaji audio renungan dari Supabase Storage.
//
// Kenapa lewat rute ini dan bukan URL Supabase langsung:
//  * Supabase mengirim `cache-control: private, no-cache`, sehingga browser
//    mengunduh ulang tiap kali play/geser posisi → audio terasa patah-patah.
//  * Lewat sini respons di-cache di CDN Vercel dan di browser (immutable),
//    dan permintaan Range dilayani dari cache, bukan ke origin setiap kali.
//
// Berkas kecil (±1,2 MB), jadi dibaca utuh lalu dipotong sesuai Range.

const BUCKET = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/audio-renungan`;
const POLA = /^[a-z0-9][a-z0-9-]*\.mp3$/;

export const runtime = "nodejs";

async function ambil(nama: string): Promise<ArrayBuffer | null> {
  const res = await fetch(`${BUCKET}/${nama}`, {
    // Simpan di Data Cache Vercel; isi berkas audio tidak pernah berubah.
    next: { revalidate: 31536000, tags: [`audio:${nama}`] },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) return null;
  return await res.arrayBuffer();
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ berkas: string }> },
) {
  const { berkas } = await params;
  if (!POLA.test(berkas)) return new Response("Tidak ditemukan", { status: 404 });

  const isi = await ambil(berkas);
  if (!isi) return new Response("Audio tidak tersedia", { status: 404 });

  const total = isi.byteLength;
  const jangkauan = req.headers.get("range");

  if (jangkauan) {
    const cocok = /^bytes=(\d*)-(\d*)$/.exec(jangkauan.trim());
    if (cocok) {
      const awal = cocok[1] ? Number(cocok[1]) : 0;
      const akhir = cocok[2]
        ? Math.min(Number(cocok[2]), total - 1)
        : total - 1;
      if (awal > akhir || awal >= total) {
        return new Response(null, {
          status: 416,
          headers: { "Content-Range": `bytes */${total}` },
        });
      }
      return new Response(isi.slice(awal, akhir + 1), {
        status: 206,
        headers: {
          "Content-Type": "audio/mpeg",
          "Content-Length": String(akhir - awal + 1),
          "Content-Range": `bytes ${awal}-${akhir}/${total}`,
          "Accept-Ranges": "bytes",
          // Jangan biarkan CDN menyimpan potongan 206: satu URL bisa
          // menyajikan byte awal untuk permintaan lain. Cukup cache browser.
          "Cache-Control": "private, max-age=31536000",
          Vary: "Range",
        },
      });
    }
  }

  return new Response(isi, {
    status: 200,
    headers: {
      "Content-Type": "audio/mpeg",
      "Content-Length": String(total),
      "Accept-Ranges": "bytes",
      "Cache-Control": "public, max-age=31536000, immutable",
      Vary: "Range",
    },
  });
}

export async function HEAD(
  _req: Request,
  { params }: { params: Promise<{ berkas: string }> },
) {
  const { berkas } = await params;
  if (!POLA.test(berkas)) return new Response(null, { status: 404 });
  const res = await fetch(`${BUCKET}/${berkas}`, {
    method: "HEAD",
    next: { revalidate: 31536000 },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return new Response(null, { status: 404 });
  return new Response(null, {
    status: 200,
    headers: {
      "Content-Type": "audio/mpeg",
      "Content-Length": res.headers.get("content-length") ?? "",
      "Accept-Ranges": "bytes",
      "Cache-Control": "public, max-age=31536000, immutable",
      Vary: "Range",
    },
  });
}

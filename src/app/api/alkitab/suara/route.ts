import { NextRequest } from "next/server";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";

// Suara Alkitab: dibuat saat diminta, lalu di-cache CDN (tidak disimpan di
// Storage Supabase). Satu permintaan = satu potong pasal (≤ 1500 karakter),
// supaya tidak melewati batas waktu function.
export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

const SUARA = "id-ID-GadisNeural";
// Harus sama dengan audio renungan (scripts/audio/buat_audio.py): Gadis +7%.
const TEMPO = "+7%";
const MAKS_KARAKTER = 1500;

const NAMA_KITAB = /^[a-z0-9]{2,4}$/;

type KitabJson = { nama: string; kode: string; pasal: string[][] };

function tolak(pesan: string, kode = 400) {
  return new Response(JSON.stringify({ galat: pesan }), {
    status: kode,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const versi = sp.get("versi") === "bimk" ? "bimk" : "tb";
  const kitab = (sp.get("kitab") ?? "").toLowerCase();
  const pasal = Number(sp.get("pasal"));
  const mulai = Number(sp.get("mulai") ?? 1);
  const akhir = Number(sp.get("akhir") ?? mulai);

  if (!NAMA_KITAB.test(kitab)) return tolak("kode kitab tidak sah");
  if (!Number.isInteger(pasal) || pasal < 1 || pasal > 200) return tolak("pasal tidak sah");
  if (!Number.isInteger(mulai) || !Number.isInteger(akhir) || mulai < 1 || akhir < mulai || akhir - mulai > 60)
    return tolak("rentang ayat tidak sah");

  const folder = versi === "tb" ? "alkitab" : "alkitab-bimk";
  let kitabJson: KitabJson;
  try {
    const r = await fetch(new URL(`/${folder}/${kitab}.json`, req.nextUrl.origin), {
      cache: "force-cache",
    });
    if (!r.ok) return tolak("kitab tidak ditemukan", 404);
    kitabJson = (await r.json()) as KitabJson;
  } catch {
    return tolak("gagal membaca teks kitab", 500);
  }

  const daftarAyat = kitabJson.pasal[pasal - 1];
  if (!daftarAyat) return tolak("pasal tidak ditemukan", 404);

  const potong = daftarAyat.slice(mulai - 1, akhir).filter(Boolean);
  if (potong.length === 0) return tolak("ayat kosong", 404);

  let teks = potong.join(" ").replace(/\s+/g, " ").trim();
  if (teks.length > MAKS_KARAKTER) teks = teks.slice(0, MAKS_KARAKTER);

  const tts = new MsEdgeTTS();
  try {
    await tts.setMetadata(SUARA, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(teks, { rate: TEMPO, pitch: "+0Hz", volume: "+0%" });
    const potongan: Buffer[] = [];
    for await (const bagian of audioStream) potongan.push(Buffer.from(bagian));
    const buf = Buffer.concat(potongan);
    if (buf.length < 500) return tolak("suara kosong", 502);

    return new Response(new Uint8Array(buf), {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Content-Length": String(buf.length),
        // Satu potongan ayat selalu sama isinya → cache selamanya di CDN.
        "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
      },
    });
  } catch {
    return tolak("gagal membuat suara", 502);
  } finally {
    try {
      tts.close();
    } catch {
      /* abaikan */
    }
  }
}

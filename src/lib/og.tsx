// Pembuat kartu bagikan (Open Graph) 1200×630 — dipakai halaman edisi dan
// halaman topik. Tanpa dependensi tambahan: next/og (satori) sudah ikut Next.
import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";

export const OG_SIZE = { width: 1200, height: 630 };

let cacheGambar: { ikon: string; logo: string } | null = null;

async function gambar() {
  if (cacheGambar) return cacheGambar;
  const baca = async (berkas: string) =>
    `data:image/png;base64,${(await readFile(path.join(process.cwd(), "public", berkas))).toString("base64")}`;
  cacheGambar = { ikon: await baca("logo-palem.png"), logo: await baca("logo-abbalove.png") };
  return cacheGambar;
}

function potong(teks: string, maks: number): string {
  const t = teks.trim();
  return t.length <= maks ? t : `${t.slice(0, maks - 1).trimEnd()}…`;
}

/** Kartu untuk satu edisi saat teduh — gaya "Kutipan" (dipilih Jo, 22 Des 2026):
 *  judul jadi kutipan besar berkurung, latar gelap dengan pendar emas + ungu. */
export async function kartuEdisi({
  judul,
  tema,
  tanggal,
}: {
  judul: string;
  tema?: string | null;
  tanggal?: string;
}) {
  const { ikon, logo } = await gambar();
  const huruf = potong(judul, 120);
  const ukuran = huruf.length > 90 ? 44 : huruf.length > 60 ? 52 : 62;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "linear-gradient(135deg,#120b18 0%,#1e1028 45%,#3a1530 100%)",
          padding: "52px 64px",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: -180,
            bottom: -260,
            width: 720,
            height: 720,
            borderRadius: 360,
            background: "radial-gradient(circle,rgba(224,138,0,0.28) 0%,rgba(224,138,0,0) 70%)",
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            right: -120,
            top: -180,
            width: 560,
            height: 560,
            borderRadius: 280,
            background: "radial-gradient(circle,rgba(150,50,150,0.5) 0%,rgba(150,50,150,0) 70%)",
            display: "flex",
          }}
        />
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logo} alt="" width={190} height={52} style={{ borderRadius: 8 }} />
          <span
            style={{
              color: "#f7c274",
              fontSize: 22,
              letterSpacing: 3,
              fontWeight: 600,
              textTransform: "uppercase",
            }}
          >
            Saat Teduh
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "flex-start", gap: 26 }}>
          <span
            style={{
              fontSize: 150,
              lineHeight: 0.8,
              color: "#f7c274",
              fontWeight: 700,
              marginTop: -18,
            }}
          >
            “
          </span>
          <div style={{ display: "flex", flexDirection: "column", gap: 18, flex: 1 }}>
            <div
              style={{
                fontSize: ukuran,
                fontWeight: 600,
                lineHeight: 1.18,
                color: "#fdf9f3",
                letterSpacing: -0.8,
                maxWidth: 960,
              }}
            >
              {huruf}
            </div>
            {tema ? (
              <span style={{ fontSize: 25, color: "#c9a0ea", letterSpacing: 1.2, fontWeight: 600 }}>
                {potong(tema, 48)}
              </span>
            ) : null}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(243,236,248,0.18)",
            paddingTop: 20,
          }}
        >
          <span style={{ color: "rgba(243,236,248,0.72)", fontSize: 24 }}>{tanggal ?? ""}</span>
          <span style={{ color: "#e08a00", fontSize: 24, fontWeight: 600 }}>sate-alpalem.xyz</span>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={ikon}
          alt=""
          width={150}
          height={150}
          style={{ position: "absolute", right: 50, bottom: 110, opacity: 0.95 }}
        />
      </div>
    ),
    OG_SIZE
  );
}

/** Kartu untuk satu halaman topik. */
export async function kartuTopik({
  tema,
  jumlah,
  rentang,
}: {
  tema: string;
  jumlah: number;
  rentang: string;
}) {
  const { ikon, logo } = await gambar();
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "linear-gradient(140deg,#0b0710 0%,#20112a 55%,#33163a 100%)",
          padding: "58px 62px",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: -120,
            bottom: -200,
            width: 600,
            height: 600,
            borderRadius: 300,
            background: "radial-gradient(circle,rgba(224,138,0,0.35) 0%,rgba(224,138,0,0) 70%)",
            display: "flex",
          }}
        />
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logo} alt="" width={190} height={52} style={{ borderRadius: 8 }} />
          <span style={{ color: "rgba(243,236,248,0.72)", fontSize: 24 }}>Topik Saat Teduh</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <span style={{ fontSize: 30, color: "#f7c274", fontWeight: 600 }}>
            {jumlah} saat teduh
          </span>
          <div
            style={{
              fontSize: tema.length > 22 ? 64 : 84,
              fontWeight: 700,
              lineHeight: 1.1,
              color: "#fdf9f3",
              letterSpacing: -1.6,
              maxWidth: 900,
            }}
          >
            {potong(tema, 60)}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <span style={{ color: "rgba(243,236,248,0.66)", fontSize: 24 }}>{rentang}</span>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={ikon}
          alt=""
          width={190}
          height={190}
          style={{ position: "absolute", right: 46, bottom: 96, opacity: 0.95 }}
        />
      </div>
    ),
    OG_SIZE
  );
}

// ===== Kartu laporan grup (1080×1080) untuk dibagikan ke WhatsApp =====

export const KARTU_GRUP_SIZE = { width: 1080, height: 1080 };

export type AnggotaKartu = {
  nama: string;
  hari_ini: boolean;
  streak: number;
  minggu?: boolean[];
};

function inisialNama(nama: string): string {
  const bagian = nama.trim().split(/\s+/).filter(Boolean);
  if (bagian.length === 0) return "?";
  if (bagian.length === 1) return bagian[0].slice(0, 2).toUpperCase();
  return (bagian[0][0] + bagian[bagian.length - 1][0]).toUpperCase();
}

/** Kartu gambar laporan bacaan satu grup — dipakai rute /grup/[id]/kartu. */
export async function kartuGrup({
  namaGrup,
  tanggal,
  anggota,
}: {
  namaGrup: string;
  tanggal: string;
  anggota: AnggotaKartu[];
}): Promise<ImageResponse> {
  const { logo } = await gambar();
  const jumlah = anggota.length;
  const sudah = anggota.filter((a) => a.hari_ini).length;
  const persen = jumlah > 0 ? Math.round((sudah / jumlah) * 100) : 0;
  const streak = anggota.reduce((m, a) => Math.max(m, a.streak ?? 0), 0);

  const MAKS_TAMPIL = 7;
  const tampil = anggota.slice(0, MAKS_TAMPIL);
  const sisa = jumlah - tampil.length;

  const kotak = (angka: string, label: string, warna: string) => (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 2,
        flex: 1,
        borderRadius: 20,
        background: "rgba(243,236,248,0.07)",
        border: "1px solid rgba(243,236,248,0.12)",
        padding: "14px 10px",
      }}
    >
      <span style={{ fontSize: 46, fontWeight: 700, color: warna, lineHeight: 1.05 }}>
        {angka}
      </span>
      <span style={{ fontSize: 19, color: "rgba(243,236,248,0.68)" }}>{label}</span>
    </div>
  );

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-start",
          gap: 30,
          background: "linear-gradient(150deg,#0b0710 0%,#1b1024 52%,#2a1330 100%)",
          padding: "50px 56px",
          position: "relative",
          color: "#fdf9f3",
        }}
      >
        <div
          style={{
            position: "absolute",
            right: -160,
            top: -180,
            width: 620,
            height: 620,
            borderRadius: 310,
            background: "radial-gradient(circle,rgba(150,50,150,0.5) 0%,rgba(150,50,150,0) 70%)",
            display: "flex",
          }}
        />

        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logo} alt="" width={180} height={49} style={{ borderRadius: 8 }} />
          <span style={{ color: "rgba(243,236,248,0.72)", fontSize: 22 }}>
            Grup Saat Teduh — Palem
          </span>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 22,
            flex: 1,
            justifyContent: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <span
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 78,
                height: 78,
                borderRadius: 22,
                background: "linear-gradient(160deg,#963296,#6b2a55)",
                fontSize: 30,
                fontWeight: 700,
                color: "#ffffff",
              }}
            >
              {inisialNama(namaGrup)}
            </span>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ fontSize: 22, color: "#f7c274", letterSpacing: 0.6 }}>{tanggal}</span>
              <span
                style={{
                  fontSize: namaGrup.length > 20 ? 40 : 50,
                  fontWeight: 700,
                  lineHeight: 1.06,
                }}
              >
                {potong(namaGrup, 34)}
              </span>
              <span style={{ fontSize: 22, color: "rgba(243,236,248,0.72)" }}>
                {jumlah} anggota · {sudah} sudah baca hari ini
              </span>
            </div>
          </div>

          <div style={{ display: "flex", gap: 14 }}>
            {kotak(`${persen}%`, "baca hari ini", "#fdf9f3")}
            {kotak(`${sudah}/${jumlah}`, "sudah hari ini", "#c9a0ea")}
            {kotak(`${streak}`, "beruntun terpanjang", "#f7c274")}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {tampil.map((a, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <span
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 42,
                    height: 42,
                    borderRadius: 21,
                    fontSize: 16,
                    fontWeight: 700,
                    color: a.hari_ini ? "#1f6b48" : "#a99bb3",
                    background: a.hari_ini ? "#b8e6cd" : "rgba(255,255,255,0.10)",
                  }}
                >
                  {inisialNama(a.nama)}
                </span>
                <span
                  style={{
                    width: 360,
                    fontSize: 26,
                    fontWeight: 600,
                    color: a.hari_ini ? "#fdf9f3" : "rgba(253,249,243,0.72)",
                  }}
                >
                  {potong(a.nama, 24)}
                </span>
                <div style={{ display: "flex", gap: 5, flex: 1 }}>
                  {(a.minggu ?? Array<boolean>(7).fill(false)).map((b, j) => (
                    <span
                      key={j}
                      style={{
                        display: "flex",
                        width: 14,
                        height: 14,
                        borderRadius: 7,
                        background: b ? "#f7c274" : "rgba(255,255,255,0.12)",
                      }}
                    />
                  ))}
                </div>
                <span style={{ fontSize: 21, color: "#f7c274", fontWeight: 600 }}>
                  {a.streak} hari
                </span>
              </div>
            ))}
            {sisa > 0 ? (
              <span style={{ fontSize: 21, color: "rgba(243,236,248,0.6)" }}>
                +{sisa} anggota lain
              </span>
            ) : null}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(243,236,248,0.16)",
            paddingTop: 20,
            marginTop: "auto",
          }}
        >
          <span style={{ fontSize: 20, color: "rgba(243,236,248,0.6)" }}>
            Hanya catatan bacaan — bukan isi saat teduh
          </span>
          <span style={{ fontSize: 24, color: "#e08a00", fontWeight: 600 }}>sate-alpalem.xyz</span>
        </div>
      </div>
    ),
    { ...KARTU_GRUP_SIZE, headers: { "Cache-Control": "private, no-store" } }
  );
}

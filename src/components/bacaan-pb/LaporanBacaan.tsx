import {
  TOTAL_HARI,
  TANGGAL_SELESAI,
  hitungLaporan,
  tanggalPanjang,
} from "@/lib/bacaan-pb";

// Kartu "Laporan bacaan saya" di halaman /bacaan-pb (rancangan bagian 8.1).
//
// Murni tampilan: semua angka dihitung hitungLaporan() dari daftar tanggal
// yang dicentang milik sendiri. Tidak membaca server/browser — dipakai komponen
// klien BacaanPb (dan halaman galeri uji lokal).
//
// Bagian yang hanya untuk program berjalan: tiga angka (selesai, beruntun,
// menyusul), 7 hari terakhir, kitab yang sedang dibaca. Setelah 18 Mei 2027
// berubah jadi rekap akhir (lihat rancangan 8.1).

export default function LaporanBacaan({
  tanggal,
  selesai,
}: {
  /** Tanggal hari ini (YYYY-MM-DD, WIB). */
  tanggal: string;
  /** Tanggal-tanggal yang sudah dicentang pemilik akun. */
  selesai: ReadonlySet<string>;
}) {
  const l = hitungLaporan(tanggal, selesai);
  const rekap = l.status === "selesai";
  const hijau = "text-[#1f6b48]";

  const angka: { nilai: string; akhiran: string; label: string; warna: string }[] =
    rekap
      ? [
          { nilai: `${l.selesai}`, akhiran: `/${TOTAL_HARI}`, label: "hari selesai", warna: "" },
          { nilai: `${l.persen}`, akhiran: "%", label: "selesai", warna: "" },
          {
            nilai: `${l.terlewat}`,
            akhiran: "",
            label: "hari terlewat",
            warna: l.terlewat === 0 ? hijau : "",
          },
        ]
      : [
          { nilai: `${l.selesai}`, akhiran: `/${TOTAL_HARI}`, label: "hari selesai", warna: "" },
          { nilai: `${l.beruntun}`, akhiran: "", label: "hari beruntun", warna: "" },
          l.sisa > 0
            ? { nilai: `${l.sisa}`, akhiran: "", label: "hari menyusul", warna: "" }
            : l.sisa === 0
              ? { nilai: "0", akhiran: "", label: "Tidak ada yang tertinggal", warna: hijau }
              : { nilai: `${-l.sisa}`, akhiran: "", label: "hari lebih maju", warna: hijau },
        ];

  return (
    <section className="mt-8" aria-labelledby="pb-laporan-judul" data-laporan-pb>
      <h2 id="pb-laporan-judul" className="judul-editorial text-[22px] text-plum">
        Laporan bacaan saya
      </h2>
      <p className="mt-1 text-[13.5px] text-tinta-2">
        {rekap
          ? `Selesai ${tanggalPanjang(TANGGAL_SELESAI)} · dihitung dari centang Anda sendiri.`
          : "Dihitung dari centang Anda sendiri."}
      </p>

      <div className="kartu mt-3 p-5 sm:p-6">
        {/* Tiga angka utama */}
        <div className="grid grid-cols-3 gap-2">
          {angka.map((a) => (
            <div key={a.label} className="rounded-2xl bg-krem-2 px-2 py-3 text-center">
              <p className={`text-[24px] font-bold leading-none ${a.warna || "text-plum"}`}>
                {a.nilai}
                {a.akhiran && (
                  <span className="text-[13px] font-semibold text-tinta-3">{a.akhiran}</span>
                )}
              </p>
              <p className="mt-1.5 text-[11.5px] leading-tight text-tinta-3">{a.label}</p>
            </div>
          ))}
        </div>

        {/* Tujuh hari terakhir (hanya selama program) */}
        {!rekap && l.tujuhHari.length > 0 && (
          <div className="mt-5">
            <h3 className="label-kecil text-tinta-3">7 hari terakhir</h3>
            <ol className="mt-2 grid grid-cols-7 gap-2">
              {l.tujuhHari.map((h) => (
                <li
                  key={h.tanggal}
                  className={`flex flex-col items-center gap-1 ${h.dalamJadwal ? "" : "opacity-40"}`}
                >
                  <span className="text-[10.5px] font-semibold uppercase tracking-[0.04em] text-tinta-3">
                    {h.hariNama}
                  </span>
                  <span
                    className={`text-[11px] leading-none ${
                      h.hariIni ? "font-bold text-ungu" : "text-tinta-3"
                    }`}
                  >
                    {h.angka}
                  </span>
                  <span
                    title={`${tanggalPanjang(h.tanggal)}: ${h.dicentang ? "sudah dicentang" : "belum dicentang"}`}
                    aria-label={`${tanggalPanjang(h.tanggal)}: ${h.dicentang ? "sudah" : "belum"} dicentang`}
                    className={`grid h-9 w-full place-items-center rounded-lg border text-[13px] font-bold ${
                      h.dicentang
                        ? "border-transparent bg-ungu text-white"
                        : "border-dashed border-garis bg-kertas text-transparent"
                    } ${h.hariIni ? "ring-2 ring-ungu ring-offset-2 ring-offset-kertas" : ""}`}
                  >
                    ✓
                  </span>
                </li>
              ))}
            </ol>
          </div>
        )}

        {/* Per bulan */}
        <div className="mt-5">
          <h3 className="label-kecil text-tinta-3">Per bulan</h3>
          <ul className="mt-2 space-y-2">
            {l.bulan.map((b) => (
              <li
                key={b.ym}
                className={`flex items-center gap-3 text-[13px] ${
                  b.belumBerjalan ? "opacity-55" : ""
                }`}
              >
                <span className="w-[74px] flex-none font-semibold text-tinta-2">
                  {b.nama.split(" ")[0]}
                </span>
                <span className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-krem-3">
                  <span
                    className="block h-full rounded-full bg-ungu"
                    style={{
                      width: `${b.total > 0 ? Math.round((b.selesai / b.total) * 100) : 0}%`,
                    }}
                  />
                </span>
                <span className="w-[46px] flex-none text-right tabular-nums text-tinta-2">
                  {b.selesai}/{b.total}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Kitab yang sedang dibaca / penutup rekap */}
        <div className="mt-5 border-t border-garis-tipis pt-4 text-[13px] leading-relaxed text-tinta-2">
          {rekap ? (
            <p>Terima kasih sudah membaca bersama sampai hari terakhir.</p>
          ) : l.kitab ? (
            <p>
              Kitab yang sedang dibaca:{" "}
              <strong className="font-semibold text-tinta">{l.kitab.nama}</strong> ·{" "}
              {l.kitab.selesai} dari {l.kitab.total} pasal
            </p>
          ) : (
            <p>Belum ada hari yang dicentang.</p>
          )}
        </div>

        <p className="mt-3 text-[12px] leading-relaxed text-tinta-3">
          Laporan ini hanya untuk Anda — daftar centang tidak pernah ditampilkan ke
          orang lain. Di grup, yang tampil hanya jumlah (bila Anda izinkan).
        </p>
      </div>
    </section>
  );
}

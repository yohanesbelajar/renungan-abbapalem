import { TOTAL_HARI } from "@/lib/bacaan-pb";
import { tonggakPb, type AnggotaPb } from "@/lib/grup-pb";
import { inisial } from "@/lib/grup-tampilan";

// Kartu "Bacaan PB 2027 · bersama" di halaman /grup dan /grup/[id]
// (rancangan bagian 8.2). Murni tampilan; angkanya dari RPC komunitas_progres_pb.
//
// Yang tampil hanya jumlah — tidak ada daftar tanggal, tidak ada peringkat.
// Anggota yang mematikan saklar di Profil tidak ikut dihitung.

export default function KartuPbBersama({
  anggota,
  bersama,
  totalAnggota,
  hariIni,
  palingJauh,
  rekap = false,
  ringkas = false,
  className = "",
}: {
  /** Anggota grup (hanya yang menampilkan progres). */
  anggota: AnggotaPb[];
  bersama: number;
  totalAnggota: number;
  hariIni: number;
  palingJauh: AnggotaPb | null;
  /** Program sudah selesai (18 Mei 2027) — kartu berubah jadi rekap. */
  rekap?: boolean;
  /** Versi pendek untuk daftar grup di /grup. */
  ringkas?: boolean;
  className?: string;
}) {
  const persen = Math.round((bersama / TOTAL_HARI) * 100);
  const semuaHariIni = totalAnggota > 0 && hariIni >= totalAnggota;
  const tonggak = rekap ? null : tonggakPb(bersama);

  return (
    <section
      className={`overflow-hidden rounded-2xl border border-garis-tipis bg-kertas ${
        ringkas ? "p-4" : "mt-4 p-4 sm:p-5"
      } ${className}`}
      data-pb-bersama={bersama}
      aria-label="Bacaan PB 2027 bersama"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="label-kecil text-ungu">Bacaan PB 2027 · bersama</p>
        <span className="text-[11px] font-semibold text-tinta-3">16 Jan – 18 Mei 2027</span>
      </div>

      <p
        className={`judul-editorial mt-1 text-plum ${
          ringkas ? "text-[19px]" : "text-[26px] leading-tight"
        }`}
      >
        {bersama} dari {TOTAL_HARI} hari
      </p>
      <p className="text-[12.5px] leading-relaxed text-tinta-2">
        {rekap ? "Program selesai — rekap grup ini." : "Sudah terlewati bersama grup ini."}
      </p>

      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-krem-3">
        <div
          className="h-full rounded-full bg-[linear-gradient(90deg,#2f9e6a,#48c78e)]"
          style={{ width: `${persen}%` }}
        />
      </div>

      {!ringkas && anggota.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Anggota yang sudah baca PB hari ini">
          {anggota.map((a) => (
            <li
              key={a.user_id}
              title={`${a.nama}: ${a.hariIni ? "sudah" : "belum"} baca PB hari ini`}
              className={`grid h-7 w-7 place-items-center rounded-full text-[10.5px] font-bold ${
                a.hariIni ? "bg-baca-ya text-[#1f6b48]" : "bg-baca-tidak text-tinta-3"
              }`}
            >
              {inisial(a.nama)}
            </li>
          ))}
        </ul>
      )}

      <p className={`text-[13px] text-tinta-2 ${!ringkas && anggota.length > 0 ? "mt-2" : "mt-2"}`}>
        <strong className="font-semibold text-tinta">
          {hariIni} dari {totalAnggota}
        </strong>{" "}
        sudah baca PB hari ini
      </p>

      {!rekap && semuaHariIni && (
        <p className="mt-1 text-[12.5px] font-semibold text-[#1f6b48]">
          Semua {totalAnggota} anggota sudah baca PB hari ini ✓
        </p>
      )}
      {!rekap && !semuaHariIni && tonggak && (
        <p className="mt-1 text-[12.5px] font-semibold text-ungu-2">{tonggak}</p>
      )}

      {palingJauh && (
        <p className="mt-3 border-t border-garis-tipis pt-3 text-[13px] text-tinta-2">
          Paling jauh sejauh ini:{" "}
          <strong className="font-semibold text-tinta">{palingJauh.nama}</strong> ·{" "}
          {palingJauh.selesai}/{TOTAL_HARI}
        </p>
      )}
    </section>
  );
}

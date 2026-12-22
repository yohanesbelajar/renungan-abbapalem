#!/usr/bin/env python3
"""Buat src/data/bacaan-pb-2027.json dari jadwal Excel Ezra.

Sumber (versi final, 22 Des 2026):
  /home/hermes/Hermes Allowed/Renungan/2027/Jadwal_Baca_Seluruh_PB_2027_REVISI.xlsx
  sheet "Jadwal Harian" (tabel JadwalPB, baris 4 = kepala, data mulai baris 5)

Jalankan sekali dari akar repo:  python3 scripts/buat-jadwal-pb.py
Tanpa openpyxl (tidak terpasang) — xlsx dibaca langsung lewat zipfile + XML.

Keluaran: src/data/bacaan-pb-2027.json — 123 hari:
  hari, tanggal (YYYY-MM-DD), hariNama, bacaan, pasal, ayat, periode,
  kitab: [{ nama, kode, pasal: [1, 2] }]  (kode dari public/alkitab/daftar.json)
"""
import datetime as dt
import json
import re
import sys
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

AKAR = Path(__file__).resolve().parent.parent
XLSX = Path("/home/hermes/Hermes Allowed/Renungan/2027/Jadwal_Baca_Seluruh_PB_2027_REVISI.xlsx")
SHEET = "xl/worksheets/sheet1.xml"
KELUARAN = AKAR / "src/data/bacaan-pb-2027.json"
DAFTAR_ALKITAB = AKAR / "public/alkitab/daftar.json"
NS = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
SERIAL_0 = dt.date(1899, 12, 30)  # serial 1 Excel = 1900-01-01

# Nama kitab di jadwal -> nama di public/alkitab/daftar.json, bila beda ejaan.
ALIAS = {
    "Mazmur": "Mazmur",
    "Wahyu": "Wahyu",
}


def baca_baris(path):
    with zipfile.ZipFile(path) as z:
        root = ET.fromstring(z.read(SHEET))
    baris = []
    for row in root.iter(NS + "row"):
        sel = {}
        for c in row:
            kol = re.match(r"[A-Z]+", c.get("r")).group(0)
            is_el = c.find(NS + "is")
            if is_el is not None:
                nilai = "".join(t.text or "" for t in is_el.iter(NS + "t"))
            else:
                ve = c.find(NS + "v")
                nilai = ve.text if ve is not None else None
            sel[kol] = nilai
        baris.append((int(row.get("r")), sel))
    return baris


def urai_bacaan(teks, peta_nama, peta_kode):
    """'Matius 1–2' / '1 Petrus 4–5; 2 Timotius 1–2' -> daftar kitab + pasal."""
    hasil = []
    for bagian in teks.split(";"):
        bagian = bagian.strip()
        m = re.match(r"^(.*?)\s+(\d+)(?:\s*[–-]\s*(\d+))?$", bagian)
        if not m:
            raise ValueError(f"Bacaan tidak dikenali: {bagian!r}")
        nama, a, b = m.group(1).strip(), int(m.group(2)), m.group(3)
        nama = ALIAS.get(nama, nama)
        if nama not in peta_nama:
            raise ValueError(f"Kitab tidak ada di daftar.json: {nama!r}")
        akhir = int(b) if b else a
        if akhir < a:
            raise ValueError(f"Rentang mundur: {bagian!r}")
        hasil.append({
            "nama": nama,
            "kode": peta_nama[nama],
            "pasal": list(range(a, akhir + 1)),
        })
    return hasil


def main():
    daftar = json.loads(DAFTAR_ALKITAB.read_text(encoding="utf-8"))
    peta_nama = {k["nama"]: k["kode"] for k in daftar}
    peta_kode = {k["kode"]: k["nama"] for k in daftar}

    hari = []
    for nomor, sel in baca_baris(XLSX):
        if nomor < 5:
            continue
        # Baris judul (1–2), kepala tabel (4), dan catatan kaki (129) tidak
        # punya nomor hari/tanggal — lewati.
        if not (sel.get("A") or "").isdigit() or not (sel.get("B") or "").isdigit():
            continue
        tgl = SERIAL_0 + dt.timedelta(days=int(sel["B"]))
        bacaan = sel["D"].strip()
        hari.append({
            "hari": int(sel["A"]),
            "tanggal": tgl.isoformat(),
            "hariNama": sel["C"].strip(),
            "bacaan": bacaan,
            "pasal": int(sel["E"]),
            "ayat": int(sel["F"]),
            "periode": sel.get("G", "").strip(),
            "kitab": urai_bacaan(bacaan, peta_nama, peta_kode),
        })

    # ---- pemeriksaan wajib (angka acuan dari Ezra) ----
    jumlah_pasal = sum(h["pasal"] for h in hari)
    jumlah_ayat = sum(h["ayat"] for h in hari)
    kitab = {k["kode"] for h in hari for k in h["kitab"]}
    print(f"hari   : {len(hari)}")
    print(f"pasal  : {jumlah_pasal}")
    print(f"ayat   : {jumlah_ayat}")
    print(f"kitab  : {len(kitab)} -> {sorted(kitab)}")
    print(f"rentang: {hari[0]['tanggal']} .. {hari[-1]['tanggal']}")
    print("periode:", sorted({h["periode"] for h in hari}))
    n_pasal_hari = sum(len(k["pasal"]) for h in hari for k in h["kitab"])
    print(f"pasal (urai ulang dari teks): {n_pasal_hari}")
    gagal = []
    if len(hari) != 123:
        gagal.append(f"hari {len(hari)} != 123")
    if jumlah_pasal != 260:
        gagal.append(f"pasal {jumlah_pasal} != 260")
    if jumlah_ayat != 7957:
        gagal.append(f"ayat {jumlah_ayat} != 7957")
    if len(kitab) != 27:
        gagal.append(f"kitab {len(kitab)} != 27")
    if n_pasal_hari != jumlah_pasal:
        gagal.append(f"uraian pasal {n_pasal_hari} != kolom pasal {jumlah_pasal}")
    if hari[0]["tanggal"] != "2027-01-16" or hari[-1]["tanggal"] != "2027-05-18":
        gagal.append("rentang tanggal tidak 2027-01-16 .. 2027-05-18")
    # nomor hari harus urut 1..123 dan tanggal maju satu hari
    for i, h in enumerate(hari):
        if h["hari"] != i + 1:
            gagal.append(f"nomor hari tidak urut di indeks {i}")
            break
        if i and (dt.date.fromisoformat(h["tanggal"]) - dt.date.fromisoformat(hari[i - 1]["tanggal"])).days != 1:
            gagal.append(f"tanggal tidak berurutan di hari {h['hari']}")
            break
    if gagal:
        print("GAGAL:", *gagal, sep="\n  ")
        sys.exit(1)

    KELUARAN.parent.mkdir(parents=True, exist_ok=True)
    KELUARAN.write_text(json.dumps(hari, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print("ditulis:", KELUARAN.relative_to(AKAR), f"({KELUARAN.stat().st_size} byte)")


if __name__ == "__main__":
    main()

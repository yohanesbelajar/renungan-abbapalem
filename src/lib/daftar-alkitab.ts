// Daftar 66 kitab (kode, nama resmi, jumlah pasal) — berkas yang sama dengan
// yang dibaca halaman /alkitab. Dimuat langsung (±2,8 KB) supaya saran "/" dan
// pengenalan ayat di kolom refleksi tidak perlu menunggu permintaan jaringan.

import data from "../../public/alkitab/daftar.json";
import type { DaftarKitab } from "./alkitab";

export const DAFTAR_KITAB: DaftarKitab[] = data;

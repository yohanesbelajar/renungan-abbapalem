#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * Uji unit pengurai ayat refleksi (src/lib/ayat-refleksi.ts) — fungsi murni.
 *
 *   node scripts/uji-ayat-refleksi.js
 *
 * Tidak perlu server, database, atau akun. Modul TS diterjemahkan ke CJS
 * memakai `typescript` yang sudah ada di devDependencies (tanpa paket baru).
 */
const fs = require("fs");
const os = require("os");
const path = require("path");
const ts = require("typescript");

const akar = path.join(__dirname, "..");
const sumber = fs.readFileSync(path.join(akar, "src/lib/ayat-refleksi.ts"), "utf8");
const keluaran = ts.transpileModule(sumber, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
});
const tmp = path.join(os.tmpdir(), `uji-ayat-refleksi-${process.pid}.js`);
fs.writeFileSync(tmp, keluaran.outputText);
const { pecahRefleksi, cariPemicu, saringKitab, pilihKitab, urlAyat } = require(tmp);
fs.unlinkSync(tmp);

const daftar = JSON.parse(fs.readFileSync(path.join(akar, "public/alkitab/daftar.json"), "utf8"));

let lulus = 0;
let gagal = 0;
function cek(nama, ok, detail = "") {
  if (ok) lulus++;
  else gagal++;
  console.log(`${ok ? "OK  " : "GAGAL"}  ${nama}${!ok && detail ? " — " + detail : ""}`);
}

// ---- 1. tautan ayat ----
function tautan(teks) {
  return pecahRefleksi(teks, daftar).filter((b) => b.jenis === "tautan");
}
function utuh(teks) {
  return pecahRefleksi(teks, daftar).map((b) => b.teks).join("");
}

const contoh = [
  ["Matius 5", "Mat", 5],
  ["Matius 5:3", "Mat", 5],
  ["Matius 5:3-12", "Mat", 5],
  ["Matius 5:3,5", "Mat", 5],
  ["Matius 5:3–12", "Mat", 5], // tanda pisah panjang
];
for (const [teks, kode, pasal] of contoh) {
  const t = tautan(teks);
  cek(
    `"${teks}" → tautan ${kode} pasal ${pasal}`,
    t.length === 1 && t[0].kode === kode && t[0].pasal === pasal && t[0].teks === teks,
    JSON.stringify(t),
  );
  cek(`"${teks}" — teks utuh tak berubah`, utuh(teks) === teks, utuh(teks));
}

const bukanTautan = [
  "Matiusss 5:3", // ejaan salah
  "Matius", // nama saja tanpa pasal
  "Matius 0", // pasal tidak ada
  "Matius 29", // Matius hanya 28 pasal
  "mat", // singkatan lewat "/" bukan nama resmi
  "/mat", // perintah "/" belum dipilih
  "aku menulis / lalu lanjut", // "/" tanpa pilihan
  "Mat 5:3", // singkatan (bukan nama lengkap)
];
for (const teks of bukanTautan) {
  const t = tautan(teks);
  cek(`bukan tautan: "${teks}"`, t.length === 0, JSON.stringify(t));
  cek(`teks utuh: "${teks}"`, utuh(teks) === teks);
}

// huruf besar/kecil tidak sensitif; teks asli dipertahankan
{
  const t = tautan("baca matius 5:3 dan KISAH PARA RASUL 2:1");
  cek(
    "huruf kecil/besar: 2 tautan (Mat, Kis)",
    t.length === 2 && t[0].kode === "Mat" && t[1].kode === "Kis",
    JSON.stringify(t),
  );
  cek("huruf kecil/besar: teks asli dipertahankan", t[0].teks === "matius 5:3", t[0].teks);
}

// nama berawalan angka panjang lebih dulu
{
  const t = tautan("1 Yohanes 4:8 lalu Yohanes 3:16 lalu 1 Korintus 13:4");
  cek(
    "1 Yohanes vs Yohanes vs 1 Korintus",
    t.length === 3 &&
      t[0].kode === "1Yo" &&
      t[0].pasal === 4 &&
      t[1].kode === "Yoh" &&
      t[2].kode === "1Ko",
    JSON.stringify(t),
  );
}

// tanda hubung/spasi di nama, dan pasal-ayat berjajar
{
  const t = tautan("Hakim hakim 3:1 dan Kidung Agung 2:1 dan Mazmur 23");
  cek(
    "nama bertanda hubung & pasal saja",
    t.length === 3 && t[0].kode === "Hak" && t[1].kode === "Kid" && t[2].kode === "Mzm" && t[2].pasal === 23,
    JSON.stringify(t),
  );
}
{
  const t = tautan("Matius 5:3,5,7-9");
  cek('daftar ayat "Matius 5:3,5,7-9"', t.length === 1 && t[0].teks === "Matius 5:3,5,7-9", JSON.stringify(t));
}

// HTML/script dari pengguna tetap teks biasa (bukan tautan, tidak dieksekusi)
{
  const teks = "<script>alert('x')</script> Matius 5:3 <img src=x onerror=alert(1)>";
  const bagian = pecahRefleksi(teks, daftar);
  cek("HTML pengguna tetap teks biasa", bagian.map((b) => b.teks).join("") === teks);
  cek("HTML pengguna: hanya 1 tautan (Matius 5:3)", bagian.filter((b) => b.jenis === "tautan").length === 1);
}

// ---- 2. alamat tautan ----
cek("urlAyat(Mat,5)", urlAyat("Mat", 5) === "/alkitab?kitab=Mat&pasal=5", urlAyat("Mat", 5));
cek("urlAyat(1Ko,13)", urlAyat("1Ko", 13) === "/alkitab?kitab=1Ko&pasal=13", urlAyat("1Ko", 13));

// ---- 3. saran "/" ----
cek("kueri kosong → semua 66 kitab", saringKitab(daftar, "").length === 66, String(saringKitab(daftar, "").length));
for (const [kueri, kode] of [
  ["mat", "Mat"],
  ["1kor", "1Ko"],
  ["1 Kor", "1Ko"],
  ["kisah", "Kis"],
  ["kisahpararasul", "Kis"],
  ["KISAH PARA RASUL", "Kis"],
  ["maz", "Mzm"],
]) {
  const hasil = saringKitab(daftar, kueri);
  cek(`saring "${kueri}" → ${kode}`, hasil.length === 1 && hasil[0].kode === kode, JSON.stringify(hasil.map((b) => b.nama)));
}
cek('saring "yoh" → 1 kitab (Yohanes)', saringKitab(daftar, "yoh").length === 1 && saringKitab(daftar, "yoh")[0].kode === "Yoh");
cek('saring "1yoh" → 1 Yohanes', saringKitab(daftar, "1yoh").length === 1 && saringKitab(daftar, "1yoh")[0].kode === "1Yo");
cek('saring "raja" → kosong (nama diawali angka)', saringKitab(daftar, "raja").length === 0);
cek('saring "zzz" → kosong', saringKitab(daftar, "zzz").length === 0);
cek("urutan daftar dipertahankan untuk kueri kosong", saringKitab(daftar, "")[0].kode === "Kej");

// ---- 4. pemicu "/" ----
cek('awal paragraf "/mat"', (() => { const p = cariPemicu("/mat", 4); return p && p.kueri === "mat" && p.mulai === 0; })());
cek('setelah spasi "Aku suka /mat"', (() => { const t = "Aku suka /mat"; const p = cariPemicu(t, t.length); return p && p.kueri === "mat" && p.mulai === t.indexOf("/"); })());
cek('setelah tanda baca "(/kisah"', (() => { const p = cariPemicu("(/kisah", 7); return p && p.kueri === "kisah"; })());
cek('tanpa spasi "teks/mat" → null', cariPemicu("teks/mat", 8) === null);
cek('"http://a" → null', cariPemicu("http://a", 8) === null);
cek('"/ " (spasi sesudah /) → null', cariPemicu("Hari ini / ", 11) === null);
cek('"/" saja → semua 66', (() => { const p = cariPemicu("Hari ini /", 10); return p && p.kueri === "" && saringKitab(daftar, p.kueri).length === 66; })());
cek('"/" di awal lalu lanjut teks biasa "aku / baik" → null', cariPemicu("aku / baik", 10) === null);

// ---- 5. memilih saran ----
{
  const teks = "Aku bersyukur. /mat";
  const p = cariPemicu(teks, teks.length);
  const h = pilihKitab(teks, p, "Matius");
  cek('pilih "/mat" → "Aku bersyukur. Matius "', h.teks === "Aku bersyukur. Matius " && h.kursor === h.teks.length, JSON.stringify(h));
  // lalu pengguna mengetik "5:3" → tautan
  const lanjut = h.teks + "5:3";
  const t = tautan(lanjut);
  cek("sesudah pilih + ketik 5:3 → tautan Matius 5:3", t.length === 1 && t[0].teks === "Matius 5:3", JSON.stringify(t));
}
{
  const teks = "Tulis /";
  const p = cariPemicu(teks, teks.length);
  const h = pilihKitab(teks, p, "1 Korintus");
  cek('pilih dari "/" kosong → "Tulis 1 Korintus "', h.teks === "Tulis 1 Korintus ", JSON.stringify(h));
}
{
  const teks = "A /mat lalu";
  const p = { mulai: 2, akhir: 6, kueri: "mat" };
  const h = pilihKitab(teks, p, "Matius");
  cek("pilih di tengah teks, sisanya utuh", h.teks === "A Matius lalu" && h.kursor === 8, JSON.stringify(h));
}
{
  const p = { mulai: 0, akhir: 4, kueri: "mat" };
  const h = pilihKitab("/mat 5", p, "Matius");
  cek("tidak menambah spasi ganda bila sesudahnya sudah spasi", h.teks === "Matius 5" && h.kursor === 6, JSON.stringify(h));
}

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);

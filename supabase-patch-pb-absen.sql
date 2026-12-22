-- =============================================================
-- Patch: ABSEN BACAAN PB 2027 (centang per hari) — Abbalove Palem: Saat Teduh
-- Dibuat: 22 Des 2026 (desain, BELUM DIJALANKAN — Jo menjalankan sendiri)
-- Sifat: HANYA menambah tabel public.pb_absen + policy BARU.
--        Tabel devotions, profiles, favorites, reading_progress, communities
--        TIDAK diubah sama sekali.
-- Jalankan manual lewat SQL Editor Supabase bila Jo menyetujui.
--
-- Aturan: centang milik PRIBADI. Hanya pemilik akun yang bisa membaca,
-- menambah, dan menghapus barisnya sendiri. Tanpa akses publik/anon.
-- Satu orang satu tanggal: unique (user_id, tanggal) — centang ganda mustahil
-- di tingkat database (tekan dua kali = baris sudah ada, diabaikan).
-- =============================================================

-- 1. TABEL PB_ABSEN ---------------------------------------------
-- tanggal = tanggal hari bacaan menurut jadwal ("2027-01-19"), bukan nomor hari.
create table if not exists public.pb_absen (
  user_id uuid not null references public.profiles (id) on delete cascade,
  tanggal date not null,
  dibuat  timestamptz not null default now(),
  unique (user_id, tanggal)
);

-- 2. RLS: hanya baris milik sendiri -----------------------------
alter table public.pb_absen enable row level security;

drop policy if exists "pb_absen_baca_sendiri" on public.pb_absen;
create policy "pb_absen_baca_sendiri" on public.pb_absen
  for select using (user_id = auth.uid());

drop policy if exists "pb_absen_tulis_sendiri" on public.pb_absen;
create policy "pb_absen_tulis_sendiri" on public.pb_absen
  for insert with check (user_id = auth.uid());

-- Membatalkan centang = menghapus baris milik sendiri.
drop policy if exists "pb_absen_hapus_sendiri" on public.pb_absen;
create policy "pb_absen_hapus_sendiri" on public.pb_absen
  for delete using (user_id = auth.uid());

-- Tidak ada policy update: baris hanya ditambah atau dihapus.

-- 3. IZIN: hanya akun login, bukan pengunjung anonim ------------
revoke all on table public.pb_absen from public, anon;
grant select, insert, delete on table public.pb_absen to authenticated;

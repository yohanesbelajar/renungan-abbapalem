-- =============================================================
-- Patch: PANEN REFLEKSI (catatan pribadi pengunjung) — Abbalove Palem: Saat Teduh
-- Dibuat: 21 Des 2026 (desain, BELUM DIJALANKAN)
-- Sifat: HANYA menambah tabel public.refleksi + policy BARU.
--        Tabel devotions, profiles, favorites, reading_progress, communities
--        TIDAK diubah sama sekali.
-- Jalankan manual lewat SQL Editor Supabase bila Jo menyetujui.
--
-- Aturan: refleksi milik PRIBADI. Hanya pemilik akun yang bisa membaca,
-- menulis, dan mengubah barisnya sendiri. Tanpa akses publik/anon.
-- =============================================================

-- 1. TABEL REFLEKSI ---------------------------------------------
-- Satu refleksi per (devotion, akun) — menyimpan lagi = menimpa yang lama.
create table if not exists public.refleksi (
  devotion_id uuid not null references public.devotions (id) on delete cascade,
  user_id     uuid not null references auth.users (id) on delete cascade,
  isi         text not null check (char_length(isi) <= 1000),
  dibuat      timestamptz not null default now(),
  primary key (devotion_id, user_id)
);

-- Daftar "Refleksi saya" di /profil: paling baru dulu per pengguna.
create index if not exists refleksi_user_dibuat_idx
  on public.refleksi (user_id, dibuat desc);

-- 2. RLS: hanya baris milik sendiri -----------------------------
alter table public.refleksi enable row level security;

drop policy if exists "refleksi_baca_sendiri" on public.refleksi;
create policy "refleksi_baca_sendiri" on public.refleksi
  for select using (user_id = auth.uid());

drop policy if exists "refleksi_tulis_sendiri" on public.refleksi;
create policy "refleksi_tulis_sendiri" on public.refleksi
  for insert with check (user_id = auth.uid());

drop policy if exists "refleksi_ubah_sendiri" on public.refleksi;
create policy "refleksi_ubah_sendiri" on public.refleksi
  for update using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Tidak ada policy delete: refleksi tidak bisa dihapus dari aplikasi.

-- 3. IZIN: hanya akun login, bukan pengunjung anonim ------------
revoke all on table public.refleksi from public, anon;
grant select, insert, update on table public.refleksi to authenticated;

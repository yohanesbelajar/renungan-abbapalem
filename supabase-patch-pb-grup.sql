-- =============================================================
-- Patch: BACAAN PB DI HALAMAN GRUP — Abbalove Palem: Saat Teduh
-- Dibuat: 22 Des 2026 (desain, BELUM DIJALANKAN — Jo menjalankan sendiri)
-- Sifat: HANYA menambah tabel public.pb_visibilitas, policy BARU, dan fungsi
--        public.komunitas_progres_pb(). Tabel devotions, profiles, favorites,
--        reading_progress, communities, community_members, pb_absen TIDAK
--        diubah sama sekali.
--
-- PRASYARAT: jalankan supabase-patch-pb-absen.sql lebih dulu (tabel pb_absen
-- harus sudah ada). Bila belum, pembuatan fungsi di bawah akan gagal.
--
-- Aturan privasi:
--  - Yang terlihat anggota grup lain hanya JUMLAH (x/123 dan ya/tidak untuk
--    hari ini). Daftar tanggal yang dicentang tidak pernah dikirim ke siapa pun.
--  - Saklar pb_visibilitas (default: tampil). Bila dimatikan, jumlah hari
--    anggota itu dikosongkan (null) — bukan 0/123 — dan tidak ikut dihitung
--    dalam kemajuan bersama grup.
--  - Fungsi SECURITY DEFINER (pola sama dengan komunitas_progres) karena
--    membaca pb_absen milik orang lain TANPA melonggarkan RLS pb_absen yang
--    sekarang hanya untuk pemilik. Fungsi hanya mengembalikan baris anggota
--    grup yang sama dengan pemanggil.
-- =============================================================

-- 1. TABEL SAKLAR VISIBILITAS ------------------------------------
-- Satu baris per akun. Tidak ada baris = tampil (bawaan).
create table if not exists public.pb_visibilitas (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  tampil  boolean not null default true,
  diubah  timestamptz not null default now()
);

-- 2. RLS: hanya pemilik yang bisa membaca & mengubah saklarnya ----
alter table public.pb_visibilitas enable row level security;

drop policy if exists "pb_visibilitas_baca_sendiri" on public.pb_visibilitas;
create policy "pb_visibilitas_baca_sendiri" on public.pb_visibilitas
  for select using (user_id = auth.uid());

drop policy if exists "pb_visibilitas_tulis_sendiri" on public.pb_visibilitas;
create policy "pb_visibilitas_tulis_sendiri" on public.pb_visibilitas
  for insert with check (user_id = auth.uid());

drop policy if exists "pb_visibilitas_ubah_sendiri" on public.pb_visibilitas;
create policy "pb_visibilitas_ubah_sendiri" on public.pb_visibilitas
  for update using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- 3. IZIN: hanya akun login, bukan pengunjung anonim ------------
revoke all on table public.pb_visibilitas from public, anon;
grant select, insert, update on table public.pb_visibilitas to authenticated;

-- 4. FUNGSI: progres Bacaan PB per anggota grup -----------------
-- Kolom:
--   grup_id     grup
--   user_id     anggota
--   pb_selesai  jumlah hari PB yang dicentang (16 Jan – 18 Mei 2027);
--               null bila anggota memilih menyembunyikan progresnya
--   pb_hari_ini true bila sudah centang PB hari ini (WIB)
--   pb_tampil   saklar anggota (bawaan true)
--   pb_bersama  jumlah hari jadwal yang sudah dicentang MINIMAL SATU anggota
--               yang menampilkan progresnya (gabungan, bukan rata-rata);
--               sama untuk semua baris dalam satu grup
create or replace function public.komunitas_progres_pb()
returns table (
  grup_id     uuid,
  user_id     uuid,
  pb_selesai  bigint,
  pb_hari_ini boolean,
  pb_tampil   boolean,
  pb_bersama  bigint
)
language sql stable security definer set search_path = public
as $$
  with anggota as (
    select m.community_id,
           m.user_id,
           coalesce(v.tampil, true) as tampil
    from community_members m
    left join pb_visibilitas v on v.user_id = m.user_id
    where exists (
      select 1 from community_members me
      where me.community_id = m.community_id
        and me.user_id = auth.uid())
  ),
  hari as (
    select (now() at time zone 'Asia/Jakarta')::date as tgl
  ),
  per_anggota as (
    select a.community_id,
           a.user_id,
           a.tampil,
           case when a.tampil then
             (select count(*)::bigint from pb_absen p
               where p.user_id = a.user_id
                 and p.tanggal between '2027-01-16' and '2027-05-18')
           else null end as selesai,
           case when a.tampil then
             exists (select 1 from pb_absen p, hari h
                      where p.user_id = a.user_id
                        and p.tanggal = h.tgl)
           else false end as hari_ini
    from anggota a
  ),
  bersama as (
    select a.community_id,
           count(distinct p.tanggal)::bigint as n
    from anggota a
    join pb_absen p
      on p.user_id = a.user_id
     and a.tampil
     and p.tanggal between '2027-01-16' and '2027-05-18'
    group by a.community_id
  )
  select pa.community_id,
         pa.user_id,
         pa.selesai,
         pa.hari_ini,
         pa.tampil,
         coalesce(b.n, 0)::bigint as pb_bersama
  from per_anggota pa
  left join bersama b on b.community_id = pa.community_id;
$$;

revoke all on function public.komunitas_progres_pb() from public, anon;
grant execute on function public.komunitas_progres_pb() to authenticated;

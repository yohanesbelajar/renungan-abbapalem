-- =============================================================
-- Api 🔥 (streak) — 15 Des 2026, putaran 2 (keputusan Jo):
--   1. "TEPAT WAKTU": tanda selesai hanya dihitung untuk api bila
--      dilakukan pada tanggal edisinya atau paling lambat besoknya
--      (WIB). Toleransi 1 hari = pembaca malam yang lewat tengah malam.
--      Menandai edisi lama (susulan) tetap tersimpan di riwayat pribadi
--      dan tetap masuk total selesai, tapi TIDAK menambah/menyambung api.
--      Bintang mingguan (minggu[]) memakai syarat tepat waktu yang sama.
--   2. RESET TAHUNAN: api mulai dari 0 setiap 1 Januari (WIB).
--      Hitungan tidak melewati tanggal 1 Jan tahun berjalan.
--      Total selesai tetap seumur hidup (tidak direset).
--   Aturan grace dari putaran 1 tetap berlaku: belum baca hari ini →
--   patokan hitung mulai kemarin; hari tanpa edisi tidak memutus.
--
-- Menggantikan isi supabase-patch-streak.sql (bentuk kolom sama).
-- =============================================================

drop function if exists public.komunitas_progres();
create function public.komunitas_progres()
returns table (
  grup_id     uuid,
  grup_nama   text,
  kode_undang text,
  user_id     uuid,
  nama        text,
  peran       text,
  bergabung   timestamptz,
  hari_ini    boolean,
  total_selesai bigint,
  streak      bigint,
  minggu      boolean[]
)
language sql security definer set search_path = public
as $$
  select m.community_id,
         c.name,
         c.invite_code,
         m.user_id,
         coalesce(nullif(btrim(p.username), ''),
                  nullif(btrim(p.display_name), ''),
                  'Anggota'),
         m.role,
         m.joined_at,
         exists (
           select 1 from reading_progress rp
           join devotions d on d.id = rp.devotion_id
           where rp.user_id = m.user_id
             and d.devotion_date = (now() at time zone 'Asia/Jakarta')::date
             and d.status = 'published'),
         (select count(*) from reading_progress rp2 where rp2.user_id = m.user_id),
         (with jangkar as (
            select case
                     when exists (
                       select 1 from reading_progress rp
                       join devotions d on d.id = rp.devotion_id
                       where rp.user_id = m.user_id
                         and d.devotion_date = (now() at time zone 'Asia/Jakarta')::date
                         and d.status = 'published')
                     then (now() at time zone 'Asia/Jakarta')::date
                     else (now() at time zone 'Asia/Jakarta')::date - 1
                   end as tgl
          ),
          urut as (
            select d.id,
                   row_number() over (order by d.devotion_date desc) as n,
                   exists (
                     select 1 from reading_progress rp
                     where rp.user_id = m.user_id
                       and rp.devotion_id = d.id
                       and (rp.completed_at at time zone 'Asia/Jakarta')::date
                           between d.devotion_date and d.devotion_date + 1
                   ) as dibaca
            from devotions d, jangkar
            where d.status = 'published'
              and d.devotion_date <= jangkar.tgl
              and d.devotion_date >= jangkar.tgl - 366
              and d.devotion_date >= date_trunc('year', (now() at time zone 'Asia/Jakarta'))::date
          ),
          putus as (select min(n) as n from urut where not dibaca)
          select count(*)::bigint
          from urut, putus
          where urut.n < coalesce(putus.n, 100000)
         ) as streak,
         mg.minggu
  from community_members m
  join communities c on c.id = m.community_id
  join profiles p on p.id = m.user_id
  cross join lateral (
    select ((now() at time zone 'Asia/Jakarta')::date
            - (extract(dow from (now() at time zone 'Asia/Jakarta')::date))::int) as awal
  ) wk
  cross join lateral (
    select array_agg(
             exists (
               select 1
               from reading_progress rp
               join devotions d on d.id = rp.devotion_id
               where rp.user_id = m.user_id
                 and d.devotion_date = wk.awal + g
                 and d.status = 'published'
                 and (rp.completed_at at time zone 'Asia/Jakarta')::date
                     between d.devotion_date and d.devotion_date + 1)
             order by g) as minggu
    from generate_series(0, 6) g
  ) mg
  where exists (
    select 1 from community_members me
    where me.community_id = m.community_id and me.user_id = auth.uid())
  order by c.name, m.joined_at;
$$;

revoke all on function public.komunitas_progres() from public, anon;
grant execute on function public.komunitas_progres() to authenticated;


-- Versi pengawas (superadmin) — logika api sama.
drop function if exists public.pengawas_progres();
create function public.pengawas_progres()
returns table (
  grup_id     uuid,
  grup_nama   text,
  kode_undang text,
  user_id     uuid,
  nama        text,
  peran       text,
  bergabung   timestamptz,
  hari_ini    boolean,
  total_selesai bigint,
  streak      bigint,
  minggu      boolean[]
)
language sql security definer set search_path = public
as $$
  select m.community_id,
         c.name,
         c.invite_code,
         m.user_id,
         coalesce(nullif(btrim(p.username), ''),
                  nullif(btrim(p.display_name), ''),
                  'Anggota'),
         m.role,
         m.joined_at,
         exists (
           select 1 from reading_progress rp
           join devotions d on d.id = rp.devotion_id
           where rp.user_id = m.user_id
             and d.devotion_date = (now() at time zone 'Asia/Jakarta')::date
             and d.status = 'published'),
         (select count(*) from reading_progress rp2 where rp2.user_id = m.user_id),
         (with jangkar as (
            select case
                     when exists (
                       select 1 from reading_progress rp
                       join devotions d on d.id = rp.devotion_id
                       where rp.user_id = m.user_id
                         and d.devotion_date = (now() at time zone 'Asia/Jakarta')::date
                         and d.status = 'published')
                     then (now() at time zone 'Asia/Jakarta')::date
                     else (now() at time zone 'Asia/Jakarta')::date - 1
                   end as tgl
          ),
          urut as (
            select d.id,
                   row_number() over (order by d.devotion_date desc) as n,
                   exists (
                     select 1 from reading_progress rp
                     where rp.user_id = m.user_id
                       and rp.devotion_id = d.id
                       and (rp.completed_at at time zone 'Asia/Jakarta')::date
                           between d.devotion_date and d.devotion_date + 1
                   ) as dibaca
            from devotions d, jangkar
            where d.status = 'published'
              and d.devotion_date <= jangkar.tgl
              and d.devotion_date >= jangkar.tgl - 366
              and d.devotion_date >= date_trunc('year', (now() at time zone 'Asia/Jakarta'))::date
          ),
          putus as (select min(n) as n from urut where not dibaca)
          select count(*)::bigint
          from urut, putus
          where urut.n < coalesce(putus.n, 100000)
         ) as streak,
         mg.minggu
  from community_members m
  join communities c on c.id = m.community_id
  join profiles p on p.id = m.user_id
  cross join lateral (
    select ((now() at time zone 'Asia/Jakarta')::date
            - (extract(dow from (now() at time zone 'Asia/Jakarta')::date))::int) as awal
  ) wk
  cross join lateral (
    select array_agg(
             exists (
               select 1
               from reading_progress rp
               join devotions d on d.id = rp.devotion_id
               where rp.user_id = m.user_id
                 and d.devotion_date = wk.awal + g
                 and d.status = 'published'
                 and (rp.completed_at at time zone 'Asia/Jakarta')::date
                     between d.devotion_date and d.devotion_date + 1)
             order by g) as minggu
    from generate_series(0, 6) g
  ) mg
  where public.is_pengawas()
  order by c.name, m.joined_at;
$$;

revoke all on function public.pengawas_progres() from public, anon;
grant execute on function public.pengawas_progres() to authenticated;

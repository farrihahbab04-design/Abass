-- ============================================================================
-- SMK Prima Unggul - Relational PostgreSQL Schema for Supabase
-- Jalankan script ini di Supabase SQL Editor (Project > SQL Editor > New Query)
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Tabel Profil Pengguna (terhubung 1-ke-1 dengan auth.users Supabase)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text not null unique,
  role text not null check (role in ('admin', 'guru', 'tenaga_kependidikan')),
  nip text not null default '-',
  position text not null default '-',
  created_at timestamptz not null default now()
);

-- 2. Tabel Master Data Siswa (TKJ, DKV, AK, BC, MPLB, BD)
create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  nis text not null unique,
  name text not null,
  kelas text not null,
  created_at timestamptz not null default now()
);

-- 3. Tabel Absensi Karyawan (berelasi Many-to-One ke public.profiles)
create table if not exists public.employee_attendance (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  date date not null,
  status text not null check (status in ('Hadir', 'Izin', 'Sakit')),
  check_in_time time without time zone,
  check_out_time time without time zone,
  note text not null default '',
  updated_at timestamptz not null default now(),
  constraint employee_attendance_user_date_unique unique (user_id, date)
);

-- 4. Tabel Absensi Siswa (berelasi ke public.students dan pencatat public.profiles)
create table if not exists public.student_attendance (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  date date not null,
  status text not null check (status in ('Hadir', 'Izin', 'Sakit', 'Alpa')),
  note text not null default '',
  recorded_by_id uuid references public.profiles(id) on delete set null,
  recorded_by_name text not null default '',
  updated_at timestamptz not null default now(),
  constraint student_attendance_student_date_unique unique (student_id, date)
);

-- 5. Indexes untuk performa query rekap & filter
create index if not exists idx_students_kelas on public.students(kelas);
create index if not exists idx_emp_att_date on public.employee_attendance(date desc);
create index if not exists idx_emp_att_user_id on public.employee_attendance(user_id);
create index if not exists idx_stud_att_date on public.student_attendance(date desc);
create index if not exists idx_stud_att_student_id on public.student_attendance(student_id);

-- 6. Trigger Otomatis: User pertama di Supabase Auth otomatis menjadi 'admin'
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  assigned_role text;
  existing_count integer;
begin
  select count(*) into existing_count from public.profiles;

  if existing_count = 0 then
    assigned_role := 'admin';
  else
    assigned_role := coalesce(new.raw_user_meta_data ->> 'role', 'tenaga_kependidikan');
    if assigned_role not in ('admin', 'guru', 'tenaga_kependidikan') then
      assigned_role := 'tenaga_kependidikan';
    end if;
  end if;

  insert into public.profiles (id, name, email, role, nip, position)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'name', ''), split_part(new.email, '@', 1)),
    new.email,
    assigned_role,
    coalesce(nullif(new.raw_user_meta_data ->> 'nip', ''), '-'),
    coalesce(nullif(new.raw_user_meta_data ->> 'position', ''), '-')
  )
  on conflict (id) do update
  set
    email = excluded.email,
    name = excluded.name,
    role = excluded.role,
    nip = excluded.nip,
    position = excluded.position;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- 7. Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.students enable row level security;
alter table public.employee_attendance enable row level security;
alter table public.student_attendance enable row level security;

-- Helper function cek role admin/guru dari profiles
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- Policies: profiles
drop policy if exists "profiles_select_self_or_admin" on public.profiles;
create policy "profiles_select_self_or_admin"
  on public.profiles for select
  using (auth.uid() = id or public.current_user_role() = 'admin');

drop policy if exists "profiles_insert_self" on public.profiles;
create policy "profiles_insert_self"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "profiles_admin_all" on public.profiles;
create policy "profiles_admin_all"
  on public.profiles for all
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- Policies: students
drop policy if exists "students_select_admin_guru" on public.students;
create policy "students_select_admin_guru"
  on public.students for select
  using (public.current_user_role() in ('admin', 'guru'));

drop policy if exists "students_write_admin" on public.students;
create policy "students_write_admin"
  on public.students for all
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- Policies: employee_attendance
drop policy if exists "emp_att_select_own_or_admin" on public.employee_attendance;
create policy "emp_att_select_own_or_admin"
  on public.employee_attendance for select
  using (auth.uid() = user_id or public.current_user_role() = 'admin');

drop policy if exists "emp_att_insert_own" on public.employee_attendance;
create policy "emp_att_insert_own"
  on public.employee_attendance for insert
  with check (auth.uid() = user_id);

drop policy if exists "emp_att_update_own" on public.employee_attendance;
create policy "emp_att_update_own"
  on public.employee_attendance for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Policies: student_attendance
drop policy if exists "stud_att_admin_guru_all" on public.student_attendance;
create policy "stud_att_admin_guru_all"
  on public.student_attendance for all
  using (public.current_user_role() in ('admin', 'guru'))
  with check (public.current_user_role() in ('admin', 'guru'));

-- 8. Data Awal Siswa SMK Prima Unggul (TKJ, DKV, AK, BC, MPLB, BD)
insert into public.students (nis, name, kelas) values
  ('20260101', 'Aditya Pratama Wijaya', 'X TKJ 1'),
  ('20260102', 'Siti Nurhaliza Putri', 'X TKJ 1'),
  ('20260103', 'Muhammad Rizky Ramadhan', 'X TKJ 1'),
  ('20260104', 'Nadia Kusuma Wardani', 'X TKJ 1'),
  ('20260201', 'Bagas Maulana Hakim', 'XI DKV 1'),
  ('20260202', 'Aulia Rahmawati', 'XI DKV 1'),
  ('20260203', 'Fajar Dwi Santoso', 'XI DKV 1'),
  ('20260204', 'Clarissa Putri Anjani', 'XI DKV 1'),
  ('20260301', 'Dewi Lestari Ningrum', 'XII AK 1'),
  ('20260302', 'Hendra Gunawan', 'XII AK 1'),
  ('20260303', 'Rina Marlina Sari', 'XII AK 1'),
  ('20260401', 'Kevin Alexander Tan', 'XI BC 1'),
  ('20260402', 'Salsabila Az-Zahra', 'XI BC 1'),
  ('20260403', 'Dimas Arya Saputra', 'XI BC 1'),
  ('20260501', 'Putri Ayu Wulandari', 'X MPLB 1'),
  ('20260502', 'Taufik Hidayatullah', 'X MPLB 1'),
  ('20260503', 'Melati Sukma Dewi', 'X MPLB 1'),
  ('20260601', 'Rafi Akbar Nugroho', 'XII BD 1'),
  ('20260602', 'Zahra Amelia Kartika', 'XII BD 1'),
  ('20260603', 'Ilham Kurniawan', 'XII BD 1')
on conflict (nis) do nothing;

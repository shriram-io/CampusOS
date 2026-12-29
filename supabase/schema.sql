-- CampusOS Production Schema & RLS (Free-Tier Supabase Ready)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text,
  role text not null default 'student' check (role in ('hod', 'faculty', 'student')),
  roll_no text,
  phone text,
  onboarding_complete boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.classes (
  id text primary key,
  name text not null,
  semester text not null default 'Sem III',
  academic_year text not null default '2026-27',
  min_attendance_pct integer not null default 75 check (min_attendance_pct between 50 and 100)
);

insert into public.classes (id, name, semester, academic_year, min_attendance_pct)
values
  ('cls-se-cse-a', 'SE-CSE-A', 'Sem III', '2026-27', 75),
  ('cls-se-cse-b', 'SE-CSE-B', 'Sem III', '2026-27', 75)
on conflict (id) do nothing;

create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  classroom_id text not null references public.classes(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  fees_total numeric not null default 60000,
  fees_paid numeric not null default 0,
  unique (classroom_id, student_id)
);

alter table public.profiles enable row level security;
alter table public.classes enable row level security;
alter table public.enrollments enable row level security;

-- Helper: check if current user is HOD
create or replace function public.is_hod()
returns boolean language sql security definer stable as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'hod'
  );
$$;

-- Profiles RLS
create policy "Users read own profile or HOD reads all"
  on public.profiles for select
  using (auth.uid() = id or public.is_hod());

create policy "Users insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users update own profile or HOD updates all"
  on public.profiles for update
  using (auth.uid() = id or public.is_hod());

-- Classes RLS (readable by authenticated users, managed by HOD)
create policy "Authenticated users read classes"
  on public.classes for select
  to authenticated using (true);

create policy "HOD manages classes"
  on public.classes for all
  using (public.is_hod());

-- Enrollments RLS (students read own, HOD reads/manages all)
create policy "Student reads own enrollment or HOD reads all"
  on public.enrollments for select
  using (student_id = auth.uid() or public.is_hod());

create policy "Student creates own enrollment during onboarding"
  on public.enrollments for insert
  with check (student_id = auth.uid() or public.is_hod());

-- Private Storage Bucket for Documents (<= 5MB, PDF/Images only)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documents', 'documents', false, 5242880, array['application/pdf','image/jpeg','image/png'])
on conflict (id) do nothing;

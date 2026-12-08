-- ============================================================================
-- CampusPulse AI — Secure PostgreSQL Schema & Row-Level Security Migration
-- ============================================================================
-- Execute in Supabase SQL Editor or via `supabase db push`.
-- Tables: profiles, departments, complaints, complaint_updates
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Domain Enums
-- ----------------------------------------------------------------------------
do $$ begin
  create type public.user_role as enum ('student', 'staff', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.complaint_status as enum (
    'submitted',
    'triaged',
    'in_progress',
    'pending_verification',
    'resolved',
    'closed'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.complaint_priority as enum ('low', 'medium', 'high', 'critical');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.complaint_category as enum (
    'electrical',
    'plumbing',
    'it_network',
    'facilities',
    'safety_security',
    'sanitation',
    'hostel_housing',
    'transport',
    'other'
  );
exception when duplicate_object then null; end $$;

-- ----------------------------------------------------------------------------
-- 2. Tables (UUID Primary Keys, Foreign Keys, Timestamps)
-- ----------------------------------------------------------------------------
create table if not exists public.departments (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text not null unique,
  contact_email text,
  sla_target_hours integer not null default 24 check (sla_target_hours > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  role public.user_role not null default 'student',
  student_id text,
  department_id uuid references public.departments(id) on delete set null,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create sequence if not exists public.complaint_ticket_seq start 1001;

create table if not exists public.complaints (
  id uuid primary key default gen_random_uuid(),
  ticket_code text not null unique default (
    'CP-' || lpad(nextval('public.complaint_ticket_seq')::text, 4, '0')
  ),
  title text not null check (char_length(trim(title)) >= 6),
  description text not null check (char_length(trim(description)) >= 15),
  category public.complaint_category not null default 'other',
  priority public.complaint_priority not null default 'medium',
  status public.complaint_status not null default 'submitted',
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  assigned_department_id uuid references public.departments(id) on delete set null,
  assigned_to_id uuid references public.profiles(id) on delete set null,
  location_building text not null,
  location_detail text,
  people_affected integer not null default 1 check (people_affected >= 1),
  resolution_notes text,
  attachment_urls text[] not null default '{}',
  ai_confidence numeric(4,2) check (ai_confidence is null or (ai_confidence >= 0 and ai_confidence <= 1)),
  ai_priority_score integer check (ai_priority_score is null or (ai_priority_score >= 0 and ai_priority_score <= 100)),
  ai_summary text,
  sla_due_at timestamptz,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.complaint_updates (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  previous_status public.complaint_status,
  new_status public.complaint_status,
  body text not null check (char_length(trim(body)) >= 1),
  is_internal boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 3. Indexes for Common Query Filters
-- ----------------------------------------------------------------------------
create index if not exists idx_departments_active_code
  on public.departments (is_active, code);

create index if not exists idx_profiles_role
  on public.profiles (role);

create index if not exists idx_profiles_department_id
  on public.profiles (department_id)
  where department_id is not null;

create index if not exists idx_complaints_reporter_created
  on public.complaints (reporter_id, created_at desc);

create index if not exists idx_complaints_dept_status_created
  on public.complaints (assigned_department_id, status, created_at desc);

create index if not exists idx_complaints_status_priority_created
  on public.complaints (status, priority, created_at desc);

create index if not exists idx_complaints_category_created
  on public.complaints (category, created_at desc);

create index if not exists idx_complaints_building
  on public.complaints (location_building);

create index if not exists idx_complaints_open_sla_due
  on public.complaints (sla_due_at)
  where status not in ('resolved', 'closed');

create index if not exists idx_complaint_updates_complaint_created
  on public.complaint_updates (complaint_id, created_at asc);

create index if not exists idx_complaint_updates_author
  on public.complaint_updates (author_id);

-- ----------------------------------------------------------------------------
-- 4. Triggers: Timestamps, Auth Signup Provisioning, Role-Escalation Guard
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_departments_updated_at on public.departments;
create trigger trg_departments_updated_at
  before update on public.departments
  for each row execute function public.set_updated_at();

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_complaints_updated_at on public.complaints;
create trigger trg_complaints_updated_at
  before update on public.complaints
  for each row execute function public.set_updated_at();

drop trigger if exists trg_complaint_updates_updated_at on public.complaint_updates;
create trigger trg_complaint_updates_updated_at
  before update on public.complaint_updates
  for each row execute function public.set_updated_at();

-- Helper functions evaluated as SECURITY DEFINER to prevent RLS recursion
create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.current_user_department_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select department_id from public.profiles where id = auth.uid();
$$;

revoke all on function public.current_user_role() from public;
grant execute on function public.current_user_role() to authenticated;

revoke all on function public.current_user_department_id() from public;
grant execute on function public.current_user_department_id() to authenticated;

-- Provision profile on auth.users signup; ALWAYS force role = 'student'
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role, student_id, department_id)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      split_part(coalesce(new.email, 'user'), '@', 1)
    ),
    'student',
    nullif(trim(new.raw_user_meta_data ->> 'student_id'), ''),
    null
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Defense-in-depth: block non-admin users from altering role or department_id
create or replace function public.prevent_privileged_profile_mutation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_role public.user_role;
  db_role text := current_setting('role', true);
begin
  if db_role in ('postgres', 'service_role', 'supabase_admin') then
    return new;
  end if;

  caller_role := public.current_user_role();

  if caller_role is distinct from 'admin' then
    if new.role is distinct from old.role then
      raise exception 'Permission denied: users cannot modify their own privileged role.';
    end if;
    if new.department_id is distinct from old.department_id then
      raise exception 'Permission denied: users cannot reassign their own department.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_prevent_privileged_profile_mutation on public.profiles;
create trigger trg_prevent_privileged_profile_mutation
  before update on public.profiles
  for each row execute function public.prevent_privileged_profile_mutation();

-- Prevent staff or non-admins from tampering with immutable complaint fields
create or replace function public.guard_complaint_immutable_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_role public.user_role;
  db_role text := current_setting('role', true);
begin
  if db_role in ('postgres', 'service_role', 'supabase_admin') then
    return new;
  end if;

  caller_role := public.current_user_role();

  if caller_role is distinct from 'admin' then
    if new.reporter_id is distinct from old.reporter_id
       or new.ticket_code is distinct from old.ticket_code
       or new.title is distinct from old.title
       or new.description is distinct from old.description
       or new.location_building is distinct from old.location_building
       or new.people_affected is distinct from old.people_affected
       or new.created_at is distinct from old.created_at then
      raise exception 'Permission denied: only administrators may alter core complaint metadata.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_complaint_immutable_fields on public.complaints;
create trigger trg_guard_complaint_immutable_fields
  before update on public.complaints
  for each row execute function public.guard_complaint_immutable_fields();

-- Non-PII campus duplicate-detection RPC for authenticated reporters
create or replace function public.list_duplicate_check_candidates()
returns table (
  id uuid,
  ticket_code text,
  title text,
  category public.complaint_category,
  location_building text,
  location_detail text,
  status public.complaint_status,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    c.id,
    c.ticket_code,
    c.title,
    c.category,
    c.location_building,
    c.location_detail,
    c.status,
    c.created_at
  from public.complaints c
  where c.status <> 'closed'
  order by c.created_at desc
  limit 150;
$$;

revoke all on function public.list_duplicate_check_candidates() from public;
grant execute on function public.list_duplicate_check_candidates() to authenticated;

-- ----------------------------------------------------------------------------
-- 5. Enable Row-Level Security on Every Table & Lock Down Anonymous Access
-- ----------------------------------------------------------------------------
alter table public.departments enable row level security;
alter table public.profiles enable row level security;
alter table public.complaints enable row level security;
alter table public.complaint_updates enable row level security;

revoke all on table public.departments from anon;
revoke all on table public.profiles from anon;
revoke all on table public.complaints from anon;
revoke all on table public.complaint_updates from anon;

-- ---- departments policies ----
drop policy if exists "Authenticated users can read active departments" on public.departments;
create policy "Authenticated users can read active departments"
  on public.departments for select
  to authenticated
  using (is_active = true or public.current_user_role() = 'admin');

drop policy if exists "Admins can manage departments" on public.departments;
create policy "Admins can manage departments"
  on public.departments for all
  to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- ---- profiles policies ----
drop policy if exists "Users can read own profile and admins read all" on public.profiles;
create policy "Users can read own profile and admins read all"
  on public.profiles for select
  to authenticated
  using (
    id = auth.uid()
    or public.current_user_role() = 'admin'
  );

drop policy if exists "Users can update own non-privileged profile fields" on public.profiles;
create policy "Users can update own non-privileged profile fields"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (
    id = auth.uid()
    and role = public.current_user_role()
    and department_id is not distinct from public.current_user_department_id()
  );

drop policy if exists "Admins can manage all profiles" on public.profiles;
create policy "Admins can manage all profiles"
  on public.profiles for all
  to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- ---- complaints policies ----
drop policy if exists "Students can read own complaints" on public.complaints;
create policy "Students can read own complaints"
  on public.complaints for select
  to authenticated
  using (
    reporter_id = auth.uid()
  );

drop policy if exists "Students can create own reports" on public.complaints;
create policy "Students can create own reports"
  on public.complaints for insert
  to authenticated
  with check (
    reporter_id = auth.uid()
    and status = 'submitted'
    and assigned_to_id is null
  );

drop policy if exists "Staff can read department complaints" on public.complaints;
create policy "Staff can read department complaints"
  on public.complaints for select
  to authenticated
  using (
    public.current_user_role() = 'staff'
    and assigned_department_id is not null
    and assigned_department_id = public.current_user_department_id()
  );

drop policy if exists "Staff can update department complaints" on public.complaints;
create policy "Staff can update department complaints"
  on public.complaints for update
  to authenticated
  using (
    public.current_user_role() = 'staff'
    and assigned_department_id is not null
    and assigned_department_id = public.current_user_department_id()
  )
  with check (
    public.current_user_role() = 'staff'
    and assigned_department_id = public.current_user_department_id()
  );

drop policy if exists "Admins can manage all complaints" on public.complaints;
create policy "Admins can manage all complaints"
  on public.complaints for all
  to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- ---- complaint_updates policies (prevent unauthorized history access) ----
drop policy if exists "Students can read public updates on own complaints" on public.complaint_updates;
create policy "Students can read public updates on own complaints"
  on public.complaint_updates for select
  to authenticated
  using (
    is_internal = false
    and exists (
      select 1 from public.complaints c
      where c.id = complaint_id
        and c.reporter_id = auth.uid()
    )
  );

drop policy if exists "Students can add public updates on own complaints" on public.complaint_updates;
create policy "Students can add public updates on own complaints"
  on public.complaint_updates for insert
  to authenticated
  with check (
    author_id = auth.uid()
    and is_internal = false
    and exists (
      select 1 from public.complaints c
      where c.id = complaint_id
        and c.reporter_id = auth.uid()
    )
  );

drop policy if exists "Staff can read department complaint updates" on public.complaint_updates;
create policy "Staff can read department complaint updates"
  on public.complaint_updates for select
  to authenticated
  using (
    public.current_user_role() = 'staff'
    and exists (
      select 1 from public.complaints c
      where c.id = complaint_id
        and c.assigned_department_id is not null
        and c.assigned_department_id = public.current_user_department_id()
    )
  );

drop policy if exists "Staff can insert department complaint updates" on public.complaint_updates;
create policy "Staff can insert department complaint updates"
  on public.complaint_updates for insert
  to authenticated
  with check (
    public.current_user_role() = 'staff'
    and author_id = auth.uid()
    and exists (
      select 1 from public.complaints c
      where c.id = complaint_id
        and c.assigned_department_id is not null
        and c.assigned_department_id = public.current_user_department_id()
    )
  );

drop policy if exists "Admins can manage all complaint updates" on public.complaint_updates;
create policy "Admins can manage all complaint updates"
  on public.complaint_updates for all
  to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- ----------------------------------------------------------------------------
-- 6. Default Campus Departments Seed (Safe Idempotent Upsert)
-- ----------------------------------------------------------------------------
insert into public.departments (name, code, sla_target_hours)
values
  ('Electrical & Power Systems', 'ELEC', 12),
  ('Plumbing & Water Works', 'PLMB', 12),
  ('IT & Campus Network', 'ITNS', 8),
  ('Facilities & HVAC Maintenance', 'FACL', 24),
  ('Campus Safety & Security', 'SECR', 4),
  ('Sanitation & Housekeeping', 'SANI', 16),
  ('Hostel & Housing Operations', 'HSTL', 24),
  ('Campus Transport Services', 'TRNS', 12),
  ('General Campus Operations', 'GENL', 36)
on conflict (code) do nothing;

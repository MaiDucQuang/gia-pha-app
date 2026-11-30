-- Migration: 001_initial_schema.sql
-- Hệ thống Quản lý Gia phả Việt Nam (Offline-first + Cloud Sync)

create extension if not exists "pgcrypto";

-- 1. Bảng Dòng họ / Gia phả
create table if not exists public.families (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  origin text,
  description text,
  founder_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- 2. Bảng Phân quyền thành viên trong dòng họ
create table if not exists public.family_member_roles (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'editor', 'viewer')),
  created_at timestamptz not null default now(),
  unique (family_id, user_id)
);

-- 3. Bảng Chi / Phái
create table if not exists public.branches (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  name text not null,
  branch_order int not null default 1,
  parent_branch_id uuid references public.branches(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- 4. Bảng Thành viên
create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  branch_id uuid references public.branches(id) on delete set null,
  full_name text not null,
  alias text,
  gender text not null check (gender in ('male', 'female', 'other')),
  avatar_url text,
  is_alive boolean not null default true,
  generation int not null default 1,
  birth_order int,
  is_eldest boolean not null default false,
  birth_date_solar text,
  birth_date_lunar text,
  death_date_solar text,
  death_date_lunar text,
  is_death_lunar_leap boolean not null default false,
  burial_place text,
  hometown text,
  occupation text,
  biography text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- 5. Bảng Quan hệ Cha/Mẹ - Con
create table if not exists public.parent_child (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  parent_id uuid not null references public.members(id) on delete cascade,
  child_id uuid not null references public.members(id) on delete cascade,
  relation_type text not null default 'biological' check (relation_type in ('biological', 'adopted')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (parent_id, child_id)
);

-- 6. Bảng Quan hệ Hôn nhân (Vợ/Chồng - Dâu/Rể)
create table if not exists public.marriages (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  partner1_id uuid not null references public.members(id) on delete cascade,
  partner2_id uuid not null references public.members(id) on delete cascade,
  marriage_order int not null default 1,
  status text not null default 'married' check (status in ('married', 'divorced', 'widowed')),
  marriage_date text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- Index tối ưu cho Sync Engine (query theo updated_at)
create index if not exists idx_branches_family_updated on public.branches (family_id, updated_at);
create index if not exists idx_members_family_updated on public.members (family_id, updated_at);
create index if not exists idx_parent_child_family_updated on public.parent_child (family_id, updated_at);
create index if not exists idx_marriages_family_updated on public.marriages (family_id, updated_at);

-- Bật Row Level Security (RLS)
alter table public.families enable row level security;
alter table public.family_member_roles enable row level security;
alter table public.branches enable row level security;
alter table public.members enable row level security;
alter table public.parent_child enable row level security;
alter table public.marriages enable row level security;

-- Helper kiểm tra quyền thành viên
create or replace function public.has_family_role(target_family_id uuid, allowed_roles text[])
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1
    from public.family_member_roles
    where family_id = target_family_id
      and user_id = auth.uid()
      and role = any(allowed_roles)
  );
$$;

-- RLS Policies
create policy "Members can view their families"
  on public.families for select
  using (public.has_family_role(id, array['owner', 'editor', 'viewer']));

create policy "Owners and editors can update family"
  on public.families for update
  using (public.has_family_role(id, array['owner', 'editor']));

create policy "Authenticated users can create family"
  on public.families for insert
  with check (auth.uid() is not null);

create policy "View branches" on public.branches for select
  using (public.has_family_role(family_id, array['owner', 'editor', 'viewer']));
create policy "Write branches" on public.branches for all
  using (public.has_family_role(family_id, array['owner', 'editor']));

create policy "View members" on public.members for select
  using (public.has_family_role(family_id, array['owner', 'editor', 'viewer']));
create policy "Write members" on public.members for all
  using (public.has_family_role(family_id, array['owner', 'editor']));

create policy "View parent_child" on public.parent_child for select
  using (public.has_family_role(family_id, array['owner', 'editor', 'viewer']));
create policy "Write parent_child" on public.parent_child for all
  using (public.has_family_role(family_id, array['owner', 'editor']));

create policy "View marriages" on public.marriages for select
  using (public.has_family_role(family_id, array['owner', 'editor', 'viewer']));
create policy "Write marriages" on public.marriages for all
  using (public.has_family_role(family_id, array['owner', 'editor']));

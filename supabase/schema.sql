-- ============================================================================
-- Self Study Spaces (SSS) — Seattle University Campus Guide
-- Complete, Idempotent Supabase Schema, RLS Policies, Storage & Seed Data
-- Paste directly into Supabase Dashboard -> SQL Editor and click "Run".
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. TABLES
-- ----------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  first_name text not null default '',
  created_at timestamptz not null default now(),
  constraint profiles_username_format check (username ~ '^[a-zA-Z0-9_]{3,20}$')
);

-- Safe migration if profiles table already existed before first_name was added
alter table public.profiles
  add column if not exists first_name text not null default '';

create unique index if not exists profiles_username_lower_idx
  on public.profiles (lower(username));

create table if not exists public.study_spaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  building text not null,
  floor text not null default 'Main Level',
  description text not null default '',
  amenities text[] not null default '{}',
  cover_photo_url text,
  available_status text not null default 'Moderate'
    check (available_status in ('Uncrowded', 'Moderate', 'Crowded')),
  status_updated_at timestamptz default now(),
  status_updated_by_username text,
  created_by uuid references auth.users(id) on delete set null,
  created_by_username text not null default 'redhawk',
  updated_by uuid references auth.users(id) on delete set null,
  updated_by_username text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  spot_id uuid not null references public.study_spaces(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  username text not null,
  convenience smallint not null check (convenience between 1 and 10),
  light smallint not null check (light between 1 and 10),
  wifi smallint not null check (wifi between 1 and 10),
  available_status text not null
    check (available_status in ('Uncrowded', 'Moderate', 'Crowded')),
  comfort smallint not null check (comfort between 1 and 10),
  comment text not null default '',
  photo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reviews_spot_id_user_id_key unique (spot_id, user_id)
);

create index if not exists reviews_spot_id_idx on public.reviews (spot_id);
create index if not exists reviews_user_id_idx on public.reviews (user_id);

create table if not exists public.spot_photos (
  id uuid primary key default gen_random_uuid(),
  spot_id uuid not null references public.study_spaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  username text not null,
  photo_url text not null,
  storage_path text not null,
  caption text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists spot_photos_spot_id_idx on public.spot_photos (spot_id);

-- ----------------------------------------------------------------------------
-- 2. AUTH TRIGGER: AUTOMATIC PROFILE CREATION ON SIGNUP
-- ----------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  raw_name text;
  raw_first_name text;
begin
  raw_name := coalesce(
    nullif(trim(new.raw_user_meta_data->>'username'), ''),
    split_part(coalesce(new.email, ''), '@', 1)
  );
  raw_name := lower(regexp_replace(raw_name, '[^a-zA-Z0-9_]', '', 'g'));

  if length(raw_name) < 3 then
    raw_name := 'su_' || substr(replace(new.id::text, '-', ''), 1, 8);
  end if;

  raw_name := left(raw_name, 20);
  raw_first_name := left(trim(coalesce(new.raw_user_meta_data->>'first_name', '')), 30);

  insert into public.profiles (id, username, first_name)
  values (new.id, raw_name, raw_first_name)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 3. ROW LEVEL SECURITY (RLS) POLICIES
-- ----------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.study_spaces enable row level security;
alter table public.reviews enable row level security;
alter table public.spot_photos enable row level security;

-- profiles
drop policy if exists "Profiles are publicly readable" on public.profiles;
create policy "Profiles are publicly readable"
  on public.profiles for select
  using (true);

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- study_spaces
drop policy if exists "Study spaces are publicly readable" on public.study_spaces;
create policy "Study spaces are publicly readable"
  on public.study_spaces for select
  using (true);

drop policy if exists "Authenticated users can create study spaces" on public.study_spaces;
create policy "Authenticated users can create study spaces"
  on public.study_spaces for insert
  to authenticated
  with check (auth.uid() = created_by);

drop policy if exists "Authenticated users can update study spaces" on public.study_spaces;
create policy "Authenticated users can update study spaces"
  on public.study_spaces for update
  to authenticated
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- reviews
drop policy if exists "Reviews are publicly readable" on public.reviews;
create policy "Reviews are publicly readable"
  on public.reviews for select
  using (true);

drop policy if exists "Authenticated users can insert their own reviews" on public.reviews;
create policy "Authenticated users can insert their own reviews"
  on public.reviews for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own reviews" on public.reviews;
create policy "Users can update their own reviews"
  on public.reviews for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own reviews" on public.reviews;
create policy "Users can delete their own reviews"
  on public.reviews for delete
  to authenticated
  using (auth.uid() = user_id);

-- spot_photos
drop policy if exists "Spot photos are publicly readable" on public.spot_photos;
create policy "Spot photos are publicly readable"
  on public.spot_photos for select
  using (true);

drop policy if exists "Authenticated users can upload spot photos" on public.spot_photos;
create policy "Authenticated users can upload spot photos"
  on public.spot_photos for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own spot photos" on public.spot_photos;
create policy "Users can delete their own spot photos"
  on public.spot_photos for delete
  to authenticated
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 4. PUBLIC STORAGE BUCKET & STORAGE RLS POLICIES (spot-photos)
-- ----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'spot-photos',
  'spot-photos',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view spot photos" on storage.objects;
create policy "Public can view spot photos"
  on storage.objects for select
  using (bucket_id = 'spot-photos');

drop policy if exists "Authenticated users can upload spot photos" on storage.objects;
create policy "Authenticated users can upload spot photos"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'spot-photos');

drop policy if exists "Uploaders can delete their own spot photos" on storage.objects;
create policy "Uploaders can delete their own spot photos"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'spot-photos' and auth.uid() = owner);

-- ----------------------------------------------------------------------------
-- 5. SEED DATA: 8 SEATTLE UNIVERSITY STUDY SPACES & INITIAL REVIEWS
-- ----------------------------------------------------------------------------

insert into public.study_spaces (
  id, name, building, floor, description, amenities,
  available_status, status_updated_at, status_updated_by_username,
  created_by_username, created_at, updated_at
)
values
  (
    '11111111-1111-4111-8111-111111111101',
    '1st Floor Casey Building',
    'Casey Building',
    '1st Floor',
    'Calm ground-floor tables tucked near the windows with rock-solid eduroam Wi-Fi and plenty of open seats between humanities seminars.',
    array['Power Outlets', 'Natural Light', 'Silent Zone'],
    'Uncrowded',
    now() - interval '35 minutes',
    'casey_scholar',
    'casey_scholar',
    now() - interval '28 days',
    now() - interval '28 days'
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'Lemieux Library – 6th Floor Silent Zone',
    'Lemieux Library & McGoldrick Learning Commons',
    '6th Floor',
    'Seattle U''s signature deep-focus quiet floor with panoramic Capitol Hill views, large windows, and individual power-equipped desks.',
    array['Silent Zone', 'Power Outlets', 'Natural Light', 'Late Night'],
    'Uncrowded',
    now() - interval '18 minutes',
    'lemieux_owl',
    'lemieux_owl',
    now() - interval '40 days',
    now() - interval '40 days'
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    'Sinegal Center – 2nd Floor Glass Atrium',
    'Sinegal Center for Science & Innovation',
    '2nd Floor',
    'Sun-drenched modern glass atrium with ergonomic booths, built-in power outlets, and nearby whiteboards for collaborative sessions.',
    array['Natural Light', 'Power Outlets', 'Group Friendly'],
    'Moderate',
    now() - interval '22 minutes',
    'capitolhill_sam',
    'capitolhill_sam',
    now() - interval '36 days',
    now() - interval '36 days'
  ),
  (
    '11111111-1111-4111-8111-111111111104',
    'Lemieux Library – 4th Floor Study Alcoves',
    'Lemieux Library',
    '4th Floor',
    'Cozy, tucked-away individual study carrels with built-in task lamps for low-distraction solo reading and exam prep.',
    array['Silent Zone', 'Power Outlets', 'Late Night'],
    'Uncrowded',
    now() - interval '45 minutes',
    'pnw_claire',
    'pnw_claire',
    now() - interval '34 days',
    now() - interval '34 days'
  ),
  (
    '11111111-1111-4111-8111-111111111105',
    'Bannan Center – Engineering Quiet Nooks',
    'Bannan Center for Science & Engineering',
    '3rd Floor',
    'Low-traffic engineering corridor tables with fast Wi-Fi and abundant power strips—ideal for late-night coding and problem sets.',
    array['Silent Zone', 'Power Outlets', 'Late Night'],
    'Uncrowded',
    now() - interval '1 hour',
    'bannan_kai',
    'bannan_kai',
    now() - interval '30 days',
    now() - interval '30 days'
  ),
  (
    '11111111-1111-4111-8111-111111111106',
    'Pigott Building – Albers Lounge',
    'Pigott Building',
    '2nd Floor',
    'Central business-school lounge with wide tables, bright windows, and a focused collaborative vibe for case studies.',
    array['Power Outlets', 'Group Friendly', 'Natural Light'],
    'Moderate',
    now() - interval '50 minutes',
    'albers_elena',
    'albers_elena',
    now() - interval '26 days',
    now() - interval '26 days'
  ),
  (
    '11111111-1111-4111-8111-111111111107',
    'Lemieux Library – Byte Café Mezzanine',
    'Lemieux Library',
    '1st Floor Mezzanine',
    'Steps away from espresso and snacks with friendly café background buzz for students who focus best outside pin-drop silence.',
    array['Group Friendly', 'Power Outlets', 'Natural Light'],
    'Moderate',
    now() - interval '12 minutes',
    'capitolhill_sam',
    'capitolhill_sam',
    now() - interval '32 days',
    now() - interval '32 days'
  ),
  (
    '11111111-1111-4111-8111-111111111108',
    'Student Center – Fireplace Lounge',
    'Student Center (STCN)',
    '1st Floor',
    'Plush couches around the warm campus fireplace—cozy for reading on rainy Seattle evenings, though outlets are limited.',
    array['Group Friendly', 'Late Night'],
    'Crowded',
    now() - interval '15 minutes',
    'pnw_claire',
    'pnw_claire',
    now() - interval '24 days',
    now() - interval '24 days'
  )
on conflict (id) do nothing;

-- Seed baseline reviews (exact 41/50 for 1st Floor Casey Building)
insert into public.reviews (
  id, spot_id, user_id, username,
  convenience, light, wifi, available_status, comfort,
  comment, created_at, updated_at
)
values
  -- 1st Floor Casey Building: 7 + 6 + 10 + 10 (Uncrowded) + 8 = 41 / 50 (Highly Recommended!)
  (
    '22222222-2222-4222-8222-222222222201',
    '11111111-1111-4111-8111-111111111101',
    null,
    'casey_scholar',
    7, 6, 10, 'Uncrowded', 8,
    'Super reliable eduroam Wi-Fi and surprisingly quiet between afternoon seminars. Easy to find a table by the windows.',
    now() - interval '3 days',
    now() - interval '3 days'
  ),
  -- Lemieux 6th Floor Silent Zone
  (
    '22222222-2222-4222-8222-222222222202',
    '11111111-1111-4111-8111-111111111102',
    null,
    'lemieux_owl',
    9, 10, 9, 'Uncrowded', 9,
    'Panoramic Capitol Hill views and pin-drop silence. Best deep-focus spot on campus for finals week.',
    now() - interval '2 days',
    now() - interval '2 days'
  ),
  (
    '22222222-2222-4222-8222-222222222203',
    '11111111-1111-4111-8111-111111111102',
    null,
    'redhawk_maya',
    8, 9, 9, 'Uncrowded', 9,
    'Love the huge windows and every desk has working outlets. Elevators can take a minute at peak hours, otherwise 10/10.',
    now() - interval '5 days',
    now() - interval '5 days'
  ),
  -- Sinegal Center 2nd Floor Glass Atrium
  (
    '22222222-2222-4222-8222-222222222204',
    '11111111-1111-4111-8111-111111111103',
    null,
    'capitolhill_sam',
    9, 10, 10, 'Moderate', 9,
    'Brightest space on campus even on rainy Seattle days. Outlets built into nearly every booth and ultra-fast Wi-Fi.',
    now() - interval '1 day',
    now() - interval '1 day'
  ),
  (
    '22222222-2222-4222-8222-222222222205',
    '11111111-1111-4111-8111-111111111103',
    null,
    'bannan_kai',
    9, 10, 9, 'Uncrowded', 8,
    'Morning light here is unreal. Grab a coffee downstairs and settle in before 10 AM.',
    now() - interval '4 days',
    now() - interval '4 days'
  ),
  -- Lemieux 4th Floor Study Alcoves
  (
    '22222222-2222-4222-8222-222222222206',
    '11111111-1111-4111-8111-111111111104',
    null,
    'pnw_claire',
    9, 8, 9, 'Uncrowded', 8,
    'Tucked-away individual carrels feel super calm and low-stress. Consistent desks with built-in lamps and outlets.',
    now() - interval '2 days',
    now() - interval '2 days'
  ),
  -- Bannan Center Engineering Quiet Nooks
  (
    '22222222-2222-4222-8222-222222222207',
    '11111111-1111-4111-8111-111111111105',
    null,
    'bannan_kai',
    8, 6, 9, 'Uncrowded', 7,
    'Hidden gem if you want zero crowds and rock-solid Wi-Fi for coding or problem sets.',
    now() - interval '3 days',
    now() - interval '3 days'
  ),
  -- Pigott Building Albers Lounge
  (
    '22222222-2222-4222-8222-222222222208',
    '11111111-1111-4111-8111-111111111106',
    null,
    'albers_elena',
    9, 8, 8, 'Moderate', 8,
    'Central to campus and super comfortable tables for case prep or group projects.',
    now() - interval '2 days',
    now() - interval '2 days'
  ),
  -- Lemieux Byte Cafe Mezzanine
  (
    '22222222-2222-4222-8222-222222222209',
    '11111111-1111-4111-8111-111111111107',
    null,
    'capitolhill_sam',
    10, 8, 8, 'Moderate', 7,
    'Steps away from espresso and snacks. Friendly café buzz if dead silence makes you sleepy.',
    now() - interval '1 day',
    now() - interval '1 day'
  ),
  -- Student Center Fireplace Lounge
  (
    '22222222-2222-4222-8222-222222222210',
    '11111111-1111-4111-8111-111111111108',
    null,
    'pnw_claire',
    8, 6, 7, 'Crowded', 9,
    'Warm fireplace and plush couches make reading feel cozy on rainy evenings. Bring a charged laptop since outlets are limited.',
    now() - interval '3 days',
    now() - interval '3 days'
  )
on conflict (id) do nothing;

-- FridgeMap core tables.
-- Locations are geography(Point, 4326) = longitude/latitude in WGS84.

-- ---------- Enums ----------
create type public.user_role as enum ('user', 'admin');
create type public.spot_kind as enum ('fridge', 'food_bank', 'church', 'restaurant', 'other');
create type public.spot_status as enum ('pending', 'approved', 'rejected');
create type public.post_kind as enum ('drop', 'spot_update');
create type public.post_status as enum ('active', 'all_gone', 'expired', 'hidden');
create type public.location_mode as enum ('exact', 'approximate');
create type public.reservation_status as enum ('active', 'cancelled', 'collected');
create type public.report_reason as enum ('no_food', 'unsafe', 'spam', 'offensive', 'other');

-- Food tags a giver can pick. Kept as a function so the list lives in one place.
create or replace function public.allowed_food_tags()
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array[
    'rice', 'bread', 'cooked_meal', 'soup_stew', 'pastries', 'snacks',
    'fruit', 'vegetables', 'drinks', 'groceries', 'baby_food', 'other'
  ]::text[]
$$;

-- ---------- profiles ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 60),
  avatar_url text,
  role public.user_role not null default 'user',
  is_blocked boolean not null default false,
  shares_count integer not null default 0 check (shares_count >= 0),
  created_at timestamptz not null default now()
);
comment on table public.profiles is 'One row per user. Private: only the user and admins can read it.';

-- ---------- spots ----------
create table public.spots (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  description text check (char_length(description) <= 500),
  kind public.spot_kind not null default 'other',
  location extensions.geography(Point, 4326) not null,
  lat double precision generated always as (extensions.st_y(location::extensions.geometry)) stored,
  lng double precision generated always as (extensions.st_x(location::extensions.geometry)) stored,
  address text check (char_length(address) <= 200),
  area_label text check (char_length(area_label) <= 80),
  hours_text text check (char_length(hours_text) <= 120),
  status public.spot_status not null default 'pending',
  suggested_by uuid references public.profiles (id) on delete set null,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
comment on table public.spots is 'Places that regularly have food: community fridges, food banks, etc.';

create index spots_location_idx on public.spots using gist (location);
create index spots_status_idx on public.spots (status);

-- ---------- posts ----------
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references public.profiles (id) on delete set null,
  spot_id uuid references public.spots (id) on delete set null,
  kind public.post_kind not null default 'drop',
  title text not null check (char_length(title) between 3 and 80),
  tags text[] not null default '{}'
    check (cardinality(tags) between 1 and 6 and tags <@ public.allowed_food_tags()),
  note text check (char_length(note) <= 300),
  photo_path text,
  portions_total integer not null check (portions_total between 1 and 500),
  portions_left integer not null check (portions_left >= 0),
  public_location extensions.geography(Point, 4326) not null,
  lat double precision generated always as (extensions.st_y(public_location::extensions.geometry)) stored,
  lng double precision generated always as (extensions.st_x(public_location::extensions.geometry)) stored,
  area_label text check (char_length(area_label) <= 80),
  location_mode public.location_mode not null default 'exact',
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  status public.post_status not null default 'active',
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  constraint posts_portions_left_le_total check (portions_left <= portions_total),
  constraint posts_window_valid check (ends_at > starts_at),
  constraint posts_spot_update_has_spot check (kind <> 'spot_update' or spot_id is not null),
  constraint posts_author_or_demo check (author_id is not null or is_demo)
);
comment on table public.posts is 'Food offers. public_location is safe to show anyone; exact address lives in post_private.';

create index posts_location_idx on public.posts using gist (public_location);
create index posts_active_idx on public.posts (ends_at) where status = 'active';
create index posts_author_idx on public.posts (author_id, created_at desc);
create index posts_spot_idx on public.posts (spot_id);

-- ---------- post_private ----------
-- Kept apart from posts so the exact address is never sent through Realtime.
create table public.post_private (
  post_id uuid primary key references public.posts (id) on delete cascade,
  exact_location extensions.geography(Point, 4326) not null,
  exact_address text check (char_length(exact_address) <= 200),
  pickup_instructions text check (char_length(pickup_instructions) <= 300)
);
comment on table public.post_private is 'Exact pickup details. Read only through get_pickup_details().';

-- ---------- reservations ----------
create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  portions integer not null check (portions between 1 and 4),
  status public.reservation_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (post_id, user_id)
);
create index reservations_user_idx on public.reservations (user_id, created_at desc);

-- ---------- reports ----------
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reason public.report_reason not null,
  note text check (char_length(note) <= 300),
  created_at timestamptz not null default now(),
  unique (post_id, reporter_id)
);
create index reports_post_idx on public.reports (post_id);

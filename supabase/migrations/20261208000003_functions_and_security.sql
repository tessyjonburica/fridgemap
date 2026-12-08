-- Functions, triggers and row-level security.
-- All writes to posts/reservations go through functions so the rules
-- (limits, portion counting, location privacy) live in one place.
-- Errors are raised with short codes the app maps to friendly messages.

-- =========================================================
-- Helpers
-- =========================================================
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  )
$$;

create or replace function public.current_user_can_act()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.profiles where id = v_uid and is_blocked) then
    raise exception 'blocked' using errcode = 'P0001';
  end if;
  return v_uid;
end;
$$;

-- =========================================================
-- New user → profile
-- =========================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    left(coalesce(
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(new.raw_user_meta_data ->> 'name', ''),
      split_part(new.email, '@', 1),
      'Neighbour'
    ), 60),
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =========================================================
-- Posting
-- =========================================================
create or replace function public.create_post(
  p_title text,
  p_tags text[],
  p_portions integer,
  p_ends_at timestamptz,
  p_lat double precision,
  p_lng double precision,
  p_location_mode public.location_mode default 'exact',
  p_area_label text default null,
  p_exact_address text default null,
  p_note text default null,
  p_pickup_instructions text default null,
  p_photo_path text default null,
  p_spot_id uuid default null
)
returns public.posts
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := public.current_user_can_act();
  v_exact extensions.geography;
  v_public extensions.geography;
  v_mode public.location_mode := p_location_mode;
  v_area text := p_area_label;
  v_kind public.post_kind := 'drop';
  v_spot public.spots;
  v_post public.posts;
begin
  -- Daily limit
  if (select count(*) from public.posts
      where author_id = v_uid and created_at > now() - interval '24 hours') >= 5 then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;

  -- Pickup window: 30 minutes to 8 hours from now (small tolerance for clock drift)
  if p_ends_at < now() + interval '25 minutes' or p_ends_at > now() + interval '8 hours 5 minutes' then
    raise exception 'invalid_window' using errcode = 'P0001';
  end if;

  if p_photo_path is not null and p_photo_path not like v_uid::text || '/%' then
    raise exception 'invalid_photo' using errcode = 'P0001';
  end if;

  if p_spot_id is not null then
    select * into v_spot from public.spots where id = p_spot_id and status = 'approved';
    if not found then
      raise exception 'spot_not_found' using errcode = 'P0001';
    end if;
    v_kind := 'spot_update';
    v_mode := 'exact';
    v_exact := v_spot.location;
    v_public := v_spot.location;
    v_area := coalesce(v_area, v_spot.area_label);
  else
    if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
      raise exception 'invalid_location' using errcode = 'P0001';
    end if;
    v_exact := extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography;
    if v_mode = 'approximate' then
      -- Move the public pin 150–350 m in a random direction.
      v_public := extensions.st_project(v_exact, 150 + random() * 200, random() * 2 * pi());
    else
      v_public := v_exact;
    end if;
  end if;

  insert into public.posts (
    author_id, spot_id, kind, title, tags, note, photo_path,
    portions_total, portions_left, public_location, area_label,
    location_mode, ends_at
  ) values (
    v_uid, p_spot_id, v_kind, btrim(p_title), p_tags, nullif(btrim(p_note), ''), p_photo_path,
    p_portions, p_portions, v_public, nullif(btrim(v_area), ''),
    v_mode, p_ends_at
  )
  returning * into v_post;

  insert into public.post_private (post_id, exact_location, exact_address, pickup_instructions)
  values (
    v_post.id,
    v_exact,
    coalesce(nullif(btrim(p_exact_address), ''), v_spot.address),
    nullif(btrim(p_pickup_instructions), '')
  );

  update public.profiles set shares_count = shares_count + 1 where id = v_uid;

  return v_post;
end;
$$;

-- Author edits: title, tags, note, and extending/shortening the window.
create or replace function public.update_post(
  p_post_id uuid,
  p_title text default null,
  p_tags text[] default null,
  p_note text default null,
  p_ends_at timestamptz default null
)
returns public.posts
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := public.current_user_can_act();
  v_post public.posts;
begin
  select * into v_post from public.posts where id = p_post_id for update;
  if not found or v_post.author_id is distinct from v_uid then
    raise exception 'not_found' using errcode = 'P0001';
  end if;
  if v_post.status <> 'active' then
    raise exception 'post_not_active' using errcode = 'P0001';
  end if;
  if p_ends_at is not null
     and (p_ends_at < now() + interval '10 minutes' or p_ends_at > now() + interval '8 hours 5 minutes') then
    raise exception 'invalid_window' using errcode = 'P0001';
  end if;

  update public.posts set
    title = coalesce(nullif(btrim(p_title), ''), title),
    tags = coalesce(p_tags, tags),
    note = case when p_note is null then note else nullif(btrim(p_note), '') end,
    ends_at = coalesce(p_ends_at, ends_at)
  where id = p_post_id
  returning * into v_post;

  return v_post;
end;
$$;

create or replace function public.mark_all_gone(p_post_id uuid)
returns public.posts
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_post public.posts;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;
  update public.posts
     set status = 'all_gone', portions_left = 0
   where id = p_post_id and author_id = v_uid and status = 'active'
  returning * into v_post;
  if not found then
    raise exception 'not_found' using errcode = 'P0001';
  end if;
  return v_post;
end;
$$;

-- =========================================================
-- Reservations
-- =========================================================
create or replace function public.reserve_portions(p_post_id uuid, p_portions integer default 1)
returns public.reservations
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := public.current_user_can_act();
  v_post public.posts;
  v_existing public.reservations;
  v_res public.reservations;
begin
  if p_portions not between 1 and 4 then
    raise exception 'invalid_portions' using errcode = 'P0001';
  end if;

  -- Lock the post row: concurrent reservations queue here, so the last
  -- portion can never be given to two people.
  select * into v_post from public.posts where id = p_post_id for update;
  if not found or v_post.status = 'hidden' then
    raise exception 'not_found' using errcode = 'P0001';
  end if;
  if v_post.status <> 'active' or v_post.ends_at <= now() then
    raise exception 'post_not_active' using errcode = 'P0001';
  end if;
  if v_post.author_id = v_uid then
    raise exception 'own_post' using errcode = 'P0001';
  end if;

  select * into v_existing from public.reservations
   where post_id = p_post_id and user_id = v_uid;
  if found and v_existing.status = 'active' then
    raise exception 'already_reserved' using errcode = 'P0001';
  end if;

  if v_post.portions_left < p_portions then
    raise exception 'not_enough_portions' using errcode = 'P0001';
  end if;

  update public.posts set portions_left = portions_left - p_portions where id = p_post_id;

  insert into public.reservations (post_id, user_id, portions, status)
  values (p_post_id, v_uid, p_portions, 'active')
  on conflict (post_id, user_id) do update
    set portions = excluded.portions, status = 'active', updated_at = now()
  returning * into v_res;

  return v_res;
end;
$$;

create or replace function public.cancel_reservation(p_post_id uuid)
returns public.reservations
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_res public.reservations;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  -- Lock the post first (same order as reserve_portions, avoids deadlocks).
  perform 1 from public.posts where id = p_post_id for update;

  update public.reservations
     set status = 'cancelled', updated_at = now()
   where post_id = p_post_id and user_id = v_uid and status = 'active'
  returning * into v_res;
  if not found then
    raise exception 'not_found' using errcode = 'P0001';
  end if;

  -- Give the portions back only while the post is still live.
  update public.posts
     set portions_left = least(portions_total, portions_left + v_res.portions)
   where id = p_post_id and status = 'active' and ends_at > now();

  return v_res;
end;
$$;

-- =========================================================
-- Reading
-- =========================================================

-- Exact pickup details: only for the author or someone with an active reservation.
-- Everyone else gets the public (possibly approximate) location.
create or replace function public.get_pickup_details(p_post_id uuid)
returns table (
  lat double precision,
  lng double precision,
  address text,
  pickup_instructions text,
  is_exact boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_post public.posts;
  v_allowed boolean;
begin
  select * into v_post from public.posts where id = p_post_id;
  if not found or (v_post.status = 'hidden' and v_post.author_id is distinct from v_uid and not public.is_admin()) then
    return;
  end if;

  v_allowed := v_post.location_mode = 'exact'
    or v_post.author_id = v_uid
    or public.is_admin()
    or exists (
      select 1 from public.reservations r
      where r.post_id = p_post_id and r.user_id = v_uid and r.status = 'active'
    );

  if v_allowed then
    return query
      select extensions.st_y(pp.exact_location::extensions.geometry),
             extensions.st_x(pp.exact_location::extensions.geometry),
             pp.exact_address,
             pp.pickup_instructions,
             true
        from public.post_private pp
       where pp.post_id = p_post_id;
  else
    return query select v_post.lat, v_post.lng, null::text, null::text, false;
  end if;
end;
$$;

-- Active posts near a point, nearest first. Runs as the caller, so RLS applies.
create or replace function public.nearby_posts(
  p_lat double precision,
  p_lng double precision,
  p_radius_m integer default 15000,
  p_tags text[] default null,
  p_limit integer default 100
)
returns table (
  id uuid,
  kind public.post_kind,
  spot_id uuid,
  title text,
  tags text[],
  note text,
  photo_path text,
  portions_total integer,
  portions_left integer,
  lat double precision,
  lng double precision,
  area_label text,
  location_mode public.location_mode,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz,
  is_demo boolean,
  distance_m double precision
)
language sql
stable
security invoker
set search_path = ''
as $$
  with origin as (
    select extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography as g
  )
  select p.id, p.kind, p.spot_id, p.title, p.tags, p.note, p.photo_path,
         p.portions_total, p.portions_left, p.lat, p.lng, p.area_label,
         p.location_mode, p.starts_at, p.ends_at, p.created_at, p.is_demo,
         extensions.st_distance(p.public_location, o.g) as distance_m
    from public.posts p, origin o
   where p.status = 'active'
     and p.ends_at > now()
     and extensions.st_dwithin(p.public_location, o.g, least(greatest(p_radius_m, 100), 50000))
     and (p_tags is null or p.tags && p_tags)
   order by p.public_location operator(extensions.<->) o.g
   limit least(greatest(p_limit, 1), 200)
$$;

create or replace function public.nearby_spots(
  p_lat double precision,
  p_lng double precision,
  p_radius_m integer default 15000,
  p_limit integer default 100
)
returns table (
  id uuid,
  name text,
  description text,
  kind public.spot_kind,
  lat double precision,
  lng double precision,
  address text,
  area_label text,
  hours_text text,
  is_demo boolean,
  last_stocked_at timestamptz,
  distance_m double precision
)
language sql
stable
security invoker
set search_path = ''
as $$
  with origin as (
    select extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography as g
  )
  select s.id, s.name, s.description, s.kind, s.lat, s.lng, s.address, s.area_label,
         s.hours_text, s.is_demo,
         (select max(p.created_at) from public.posts p
           where p.spot_id = s.id and p.status in ('active', 'all_gone', 'expired')) as last_stocked_at,
         extensions.st_distance(s.location, o.g) as distance_m
    from public.spots s, origin o
   where s.status = 'approved'
     and extensions.st_dwithin(s.location, o.g, least(greatest(p_radius_m, 100), 50000))
   order by s.location operator(extensions.<->) o.g
   limit least(greatest(p_limit, 1), 200)
$$;

-- Public totals for the landing page.
create or replace function public.impact_stats()
returns table (posts_total bigint, portions_shared bigint, spots_total bigint, active_now bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select count(*) from public.posts where status <> 'hidden' and not is_demo),
    (select coalesce(sum(portions_total - portions_left), 0) from public.posts where status <> 'hidden' and not is_demo),
    (select count(*) from public.spots where status = 'approved' and not is_demo),
    (select count(*) from public.posts where status = 'active' and ends_at > now())
$$;

-- =========================================================
-- Moderation
-- =========================================================
create or replace function public.handle_new_report()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(distinct reporter_id) from public.reports where post_id = new.post_id) >= 3 then
    update public.posts set status = 'hidden' where id = new.post_id and status <> 'hidden';
  end if;
  return new;
end;
$$;

create trigger on_report_created
  after insert on public.reports
  for each row execute function public.handle_new_report();

create or replace function public.admin_set_user_blocked(p_user_id uuid, p_blocked boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = 'P0001';
  end if;
  update public.profiles set is_blocked = p_blocked where id = p_user_id;
  if p_blocked then
    update public.posts set status = 'hidden' where author_id = p_user_id and status = 'active';
  end if;
end;
$$;

-- =========================================================
-- Row-level security
-- =========================================================
alter table public.profiles enable row level security;
alter table public.spots enable row level security;
alter table public.posts enable row level security;
alter table public.post_private enable row level security;
alter table public.reservations enable row level security;
alter table public.reports enable row level security;

-- Start from nothing, then grant only what each role needs.
revoke all on public.profiles, public.spots, public.posts, public.post_private,
              public.reservations, public.reports from anon, authenticated;

-- profiles: private to the owner (and admins). Users may edit only name/avatar.
grant select on public.profiles to authenticated;
grant update (display_name, avatar_url) on public.profiles to authenticated;
create policy "profiles: read own or admin" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));
create policy "profiles: update own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- spots: approved spots are public; anyone signed in can suggest one.
grant select on public.spots to anon, authenticated;
grant insert (name, description, kind, location, address, area_label, hours_text, suggested_by)
  on public.spots to authenticated;
grant update, delete on public.spots to authenticated;
create policy "spots: read approved, own or admin" on public.spots
  for select to anon, authenticated
  using (status = 'approved' or suggested_by = (select auth.uid()) or (select public.is_admin()));
create policy "spots: suggest" on public.spots
  for insert to authenticated
  with check (
    suggested_by = (select auth.uid())
    and status = 'pending'
    and not is_demo
    and not exists (select 1 from public.profiles where id = (select auth.uid()) and is_blocked)
  );
create policy "spots: admin update" on public.spots
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "spots: admin delete" on public.spots
  for delete to authenticated
  using ((select public.is_admin()));

-- posts: anyone can read non-hidden posts. Writes go through functions; admins can update.
grant select on public.posts to anon, authenticated;
grant update on public.posts to authenticated;
create policy "posts: read visible, own or admin" on public.posts
  for select to anon, authenticated
  using (status <> 'hidden' or author_id = (select auth.uid()) or (select public.is_admin()));
create policy "posts: admin update" on public.posts
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- post_private: no direct access at all. Use get_pickup_details().

-- reservations: you can see your own. Writes go through functions.
grant select on public.reservations to authenticated;
create policy "reservations: read own" on public.reservations
  for select to authenticated
  using (user_id = (select auth.uid()));

-- reports: signed-in users can report (not their own posts); admins can read.
grant insert (post_id, reason, note, reporter_id) on public.reports to authenticated;
grant select on public.reports to authenticated;
create policy "reports: create" on public.reports
  for insert to authenticated
  with check (
    reporter_id = (select auth.uid())
    and not exists (select 1 from public.profiles where id = (select auth.uid()) and is_blocked)
    and not exists (select 1 from public.posts where id = post_id and author_id = (select auth.uid()))
  );
create policy "reports: admin read" on public.reports
  for select to authenticated
  using ((select public.is_admin()));

-- =========================================================
-- Function permissions
-- =========================================================
revoke execute on all functions in schema public from public, anon, authenticated;

grant execute on function public.allowed_food_tags() to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.nearby_posts(double precision, double precision, integer, text[], integer) to anon, authenticated;
grant execute on function public.nearby_spots(double precision, double precision, integer, integer) to anon, authenticated;
grant execute on function public.get_pickup_details(uuid) to anon, authenticated;
grant execute on function public.impact_stats() to anon, authenticated;

grant execute on function public.current_user_can_act() to authenticated;
grant execute on function public.create_post(text, text[], integer, timestamptz, double precision, double precision, public.location_mode, text, text, text, text, text, uuid) to authenticated;
grant execute on function public.update_post(uuid, text, text[], text, timestamptz) to authenticated;
grant execute on function public.mark_all_gone(uuid) to authenticated;
grant execute on function public.reserve_portions(uuid, integer) to authenticated;
grant execute on function public.cancel_reservation(uuid) to authenticated;
grant execute on function public.admin_set_user_blocked(uuid, boolean) to authenticated;

-- Future functions don't get public execute by default.
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

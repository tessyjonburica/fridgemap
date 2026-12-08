-- Phase 7: reports, account status, spot suggestions and the admin page.
-- Same pattern as before: writes go through SECURITY DEFINER functions that
-- check the caller themselves and raise short error codes.

-- =========================================================
-- Reports
-- =========================================================

-- People can see their own reports, so the post page can say "You reported this".
create policy "reports: read own" on public.reports
  for select to authenticated
  using (reporter_id = (select auth.uid()));

-- One report per person per post. Reporting twice is not an error.
create or replace function public.report_post(
  p_post_id uuid,
  p_reason public.report_reason,
  p_note text default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := public.current_user_can_act();
  v_post public.posts;
  v_id uuid;
begin
  select * into v_post from public.posts where id = p_post_id;
  if not found or v_post.status = 'hidden' then
    raise exception 'not_found' using errcode = 'P0001';
  end if;
  if v_post.author_id = v_uid then
    raise exception 'own_post' using errcode = 'P0001';
  end if;

  insert into public.reports (post_id, reporter_id, reason, note)
  values (p_post_id, v_uid, p_reason, nullif(left(btrim(coalesce(p_note, '')), 300), ''))
  on conflict (post_id, reporter_id) do nothing
  returning id into v_id;

  return case when v_id is null then 'already_reported' else 'reported' end;
end;
$$;

-- =========================================================
-- The signed-in person's own standing: blocked, admin, daily posts left
-- =========================================================
create or replace function public.my_account_status()
returns table (
  is_blocked boolean,
  is_admin boolean,
  posts_last_24h integer,
  daily_limit integer,
  next_post_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  with me as (
    select p.* from public.profiles p where p.id = (select auth.uid())
  ),
  recent as (
    select created_at from public.posts
     where author_id = (select auth.uid()) and created_at > now() - interval '24 hours'
     order by created_at desc
  )
  select
    me.is_blocked,
    me.role = 'admin',
    (select count(*)::integer from recent),
    5,
    -- When the 5th most recent post leaves the 24-hour window.
    case when (select count(*) from recent) >= 5
      then (select created_at from recent offset 4 limit 1) + interval '24 hours'
    end
  from me
$$;

-- =========================================================
-- Spot suggestions
-- =========================================================
create or replace function public.suggest_spot(
  p_name text,
  p_kind public.spot_kind,
  p_lat double precision,
  p_lng double precision,
  p_address text default null,
  p_area_label text default null,
  p_hours_text text default null,
  p_description text default null
)
returns public.spots
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := public.current_user_can_act();
  v_spot public.spots;
begin
  if (select count(*) from public.spots
      where suggested_by = v_uid and created_at > now() - interval '24 hours') >= 3 then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;
  if char_length(btrim(coalesce(p_name, ''))) not between 2 and 80 then
    raise exception 'invalid_name' using errcode = 'P0001';
  end if;
  if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
    raise exception 'invalid_location' using errcode = 'P0001';
  end if;

  insert into public.spots (name, kind, location, address, area_label, hours_text, description, status, suggested_by)
  values (
    btrim(p_name),
    p_kind,
    extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography,
    nullif(left(btrim(coalesce(p_address, '')), 200), ''),
    nullif(left(btrim(coalesce(p_area_label, '')), 80), ''),
    nullif(left(btrim(coalesce(p_hours_text, '')), 120), ''),
    nullif(left(btrim(coalesce(p_description, '')), 500), ''),
    'pending',
    v_uid
  )
  returning * into v_spot;
  return v_spot;
end;
$$;

-- =========================================================
-- Admin
-- =========================================================
create or replace function public.assert_admin()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = 'P0001';
  end if;
end;
$$;

-- Reported posts, most reported first, with each report and the author.
create or replace function public.admin_report_queue()
returns table (
  post_id uuid,
  title text,
  tags text[],
  status public.post_status,
  area_label text,
  ends_at timestamptz,
  created_at timestamptz,
  is_demo boolean,
  author_id uuid,
  author_name text,
  author_email text,
  author_blocked boolean,
  author_is_admin boolean,
  report_count integer,
  last_reported_at timestamptz,
  reports jsonb
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.assert_admin();
  return query
    select p.id, p.title, p.tags, p.status, p.area_label, p.ends_at, p.created_at, p.is_demo,
           p.author_id, pr.display_name, u.email::text, coalesce(pr.is_blocked, false),
           coalesce(pr.role = 'admin', false),
           count(r.id)::integer,
           max(r.created_at),
           jsonb_agg(jsonb_build_object('reason', r.reason, 'note', r.note, 'created_at', r.created_at)
                     order by r.created_at desc)
      from public.reports r
      join public.posts p on p.id = r.post_id
      left join public.profiles pr on pr.id = p.author_id
      left join auth.users u on u.id = p.author_id
     group by p.id, pr.id, u.id
     order by (p.status = 'hidden') asc, count(r.id) desc, max(r.created_at) desc
     limit 200;
end;
$$;

-- Hide a post, or put it back. Putting it back clears its reports, so the
-- next single report doesn't hide it again straight away.
create or replace function public.admin_set_post_hidden(p_post_id uuid, p_hidden boolean)
returns public.posts
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_post public.posts;
begin
  perform public.assert_admin();
  if p_hidden then
    update public.posts set status = 'hidden' where id = p_post_id returning * into v_post;
  else
    update public.posts set status = case
        when ends_at <= now() then 'expired'::public.post_status
        when portions_left = 0 then 'all_gone'::public.post_status
        else 'active'::public.post_status
      end
     where id = p_post_id and status = 'hidden'
    returning * into v_post;
    delete from public.reports where post_id = p_post_id;
  end if;
  if v_post.id is null then
    select * into v_post from public.posts where id = p_post_id;
    if not found then
      raise exception 'not_found' using errcode = 'P0001';
    end if;
  end if;
  return v_post;
end;
$$;

-- "Looks fine": clear the reports on a visible post.
create or replace function public.admin_dismiss_reports(p_post_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.assert_admin();
  delete from public.reports where post_id = p_post_id;
end;
$$;

-- Find people by name or email. With no search, lists blocked people.
create or replace function public.admin_search_users(p_query text default null)
returns table (
  id uuid,
  display_name text,
  email text,
  is_admin boolean,
  is_blocked boolean,
  shares_count integer,
  reports_received integer,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_q text := nullif(btrim(coalesce(p_query, '')), '');
begin
  perform public.assert_admin();
  return query
    select p.id, p.display_name, u.email::text, p.role = 'admin', p.is_blocked, p.shares_count,
           (select count(*)::integer from public.reports r
              join public.posts po on po.id = r.post_id where po.author_id = p.id),
           p.created_at
      from public.profiles p
      left join auth.users u on u.id = p.id
     where case
       when v_q is null then p.is_blocked
       else p.display_name ilike '%' || v_q || '%' or u.email ilike '%' || v_q || '%' or p.id::text = v_q
     end
     order by p.is_blocked desc, p.created_at desc
     limit 50;
end;
$$;

-- Blocking: admins can't be blocked (so an admin can't lock everyone out).
create or replace function public.admin_set_user_blocked(p_user_id uuid, p_blocked boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.assert_admin();
  if p_blocked and exists (select 1 from public.profiles where id = p_user_id and role = 'admin') then
    raise exception 'cannot_block_admin' using errcode = 'P0001';
  end if;
  update public.profiles set is_blocked = p_blocked where id = p_user_id;
  if not found then
    raise exception 'not_found' using errcode = 'P0001';
  end if;
  if p_blocked then
    update public.posts set status = 'hidden' where author_id = p_user_id and status = 'active';
  end if;
end;
$$;

-- Spots waiting for a decision (and recently decided ones).
create or replace function public.admin_spot_queue()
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
  status public.spot_status,
  created_at timestamptz,
  suggested_by uuid,
  suggester_name text,
  suggester_email text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.assert_admin();
  return query
    select s.id, s.name, s.description, s.kind, s.lat, s.lng, s.address, s.area_label, s.hours_text,
           s.status, s.created_at, s.suggested_by, pr.display_name, u.email::text
      from public.spots s
      left join public.profiles pr on pr.id = s.suggested_by
      left join auth.users u on u.id = s.suggested_by
     where s.status = 'pending' or (s.suggested_by is not null and s.created_at > now() - interval '30 days')
     order by (s.status = 'pending') desc, s.created_at desc
     limit 200;
end;
$$;

create or replace function public.admin_set_spot_status(p_spot_id uuid, p_status public.spot_status)
returns public.spots
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_spot public.spots;
begin
  perform public.assert_admin();
  update public.spots set status = p_status where id = p_spot_id returning * into v_spot;
  if not found then
    raise exception 'not_found' using errcode = 'P0001';
  end if;
  return v_spot;
end;
$$;

-- =========================================================
-- Permissions
-- =========================================================
revoke execute on function public.assert_admin() from public, anon, authenticated;

grant execute on function public.report_post(uuid, public.report_reason, text) to authenticated;
grant execute on function public.my_account_status() to authenticated;
grant execute on function public.suggest_spot(text, public.spot_kind, double precision, double precision, text, text, text, text) to authenticated;
grant execute on function public.admin_report_queue() to authenticated;
grant execute on function public.admin_set_post_hidden(uuid, boolean) to authenticated;
grant execute on function public.admin_dismiss_reports(uuid) to authenticated;
grant execute on function public.admin_search_users(text) to authenticated;
grant execute on function public.admin_set_user_blocked(uuid, boolean) to authenticated;
grant execute on function public.admin_spot_queue() to authenticated;
grant execute on function public.admin_set_spot_status(uuid, public.spot_status) to authenticated;

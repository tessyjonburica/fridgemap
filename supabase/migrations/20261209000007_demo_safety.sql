-- Demo posts are examples, not food.
-- 1. Nobody can reserve a demo post (they point at real streets with no food there).
-- 2. "On the map right now" on the home page counts real posts only.
-- To take demo data off a live site entirely, run: select public.remove_demo_data();
-- (defined in supabase/seed/demo_lagos.sql; the seed file can put it back).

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
  if v_post.is_demo then
    raise exception 'demo_post' using errcode = 'P0001';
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
    (select count(*) from public.posts where status = 'active' and ends_at > now() and not is_demo)
$$;

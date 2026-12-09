-- FridgeMap rule tests.
-- Runs as one DO block that always ends by raising an exception, so every
-- change it makes is rolled back. The exception message is the test report:
-- "ALL PASSED (n)" or a list of failures.

do $$
declare
  giver uuid := gen_random_uuid();
  finder uuid := gen_random_uuid();
  finder2 uuid := gen_random_uuid();
  r1 uuid := gen_random_uuid();
  r2 uuid := gen_random_uuid();
  r3 uuid := gen_random_uuid();
  v_post public.posts;
  v_approx public.posts;
  v_count integer;
  v_text text;
  v_bool boolean;
  v_lat double precision;
  passed integer := 0;
  failures text[] := '{}';

begin
  -- ---------- Setup: test users (profiles come from the auth trigger) ----------
  insert into auth.users (id, email, aud, role, raw_user_meta_data)
  values
    (giver,  'giver@test.local',  'authenticated', 'authenticated', '{"full_name":"Giver"}'),
    (finder, 'finder@test.local', 'authenticated', 'authenticated', '{}'),
    (finder2,'finder2@test.local','authenticated', 'authenticated', '{}'),
    (r1, 'r1@test.local', 'authenticated', 'authenticated', '{}'),
    (r2, 'r2@test.local', 'authenticated', 'authenticated', '{}'),
    (r3, 'r3@test.local', 'authenticated', 'authenticated', '{}');

  -- 1. Profile created by trigger with a display name
  select display_name into v_text from public.profiles where id = giver;
  if v_text = 'Giver' then passed := passed + 1; else failures := failures || 'profile trigger'; end if;

  -- ---------- Act as the giver ----------
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', giver, 'role', 'authenticated')::text, true);

  -- 2. Create an exact post
  v_post := public.create_post('Test jollof', array['rice'], 3, now() + interval '2 hours', 6.5, 3.37,
                               'exact', 'Yaba', '12 Test Street', null, 'Ring the bell');
  if v_post.portions_left = 3 then passed := passed + 1; else failures := failures || 'create exact post'; end if;

  -- 3. Create an approximate post: public pin moved 150–350 m
  v_approx := public.create_post('Test bread', array['bread'], 2, now() + interval '2 hours', 6.5, 3.37, 'approximate');
  select extensions.st_distance(v_approx.public_location,
           extensions.st_setsrid(extensions.st_makepoint(3.37, 6.5), 4326)::extensions.geography)
    into v_lat;
  if v_lat between 140 and 360 then passed := passed + 1; else failures := failures || ('approx jitter ' || v_lat); end if;

  -- 4. Invalid window rejected
  begin
    perform public.create_post('Bad window', array['rice'], 1, now() + interval '10 hours', 6.5, 3.37);
    failures := failures || 'window not enforced';
  exception when others then
    if sqlerrm = 'invalid_window' then passed := passed + 1; else failures := failures || ('window: ' || sqlerrm); end if;
  end;

  -- 5. Bad tags rejected
  begin
    perform public.create_post('Bad tags', array['caviar'], 1, now() + interval '2 hours', 6.5, 3.37);
    failures := failures || 'tags not enforced';
  exception when check_violation then passed := passed + 1;
  end;

  -- 6. Direct insert into posts is not allowed
  begin
    insert into public.posts (author_id, title, tags, portions_total, portions_left, public_location, ends_at)
    values (giver, 'Sneaky', array['rice'], 1, 1,
            extensions.st_setsrid(extensions.st_makepoint(3.37, 6.5), 4326)::extensions.geography,
            now() + interval '1 hour');
    failures := failures || 'direct insert allowed';
  exception when insufficient_privilege then passed := passed + 1;
  end;

  -- 7. Daily limit: 2 posts made, 3 more allowed, the 6th fails
  perform public.create_post('Limit 3', array['rice'], 1, now() + interval '2 hours', 6.5, 3.37);
  perform public.create_post('Limit 4', array['rice'], 1, now() + interval '2 hours', 6.5, 3.37);
  perform public.create_post('Limit 5', array['rice'], 1, now() + interval '2 hours', 6.5, 3.37);
  begin
    perform public.create_post('Limit 6', array['rice'], 1, now() + interval '2 hours', 6.5, 3.37);
    failures := failures || 'rate limit not enforced';
  exception when others then
    if sqlerrm = 'rate_limited' then passed := passed + 1; else failures := failures || ('rate: ' || sqlerrm); end if;
  end;

  -- 8. Giver cannot reserve own post
  begin
    perform public.reserve_portions(v_post.id, 1);
    failures := failures || 'own reservation allowed';
  exception when others then
    if sqlerrm = 'own_post' then passed := passed + 1; else failures := failures || ('own: ' || sqlerrm); end if;
  end;

  -- 9. post_private is not readable directly
  begin
    perform 1 from public.post_private;
    failures := failures || 'post_private readable';
  exception when insufficient_privilege then passed := passed + 1;
  end;

  -- ---------- Act as anonymous visitor ----------
  perform set_config('role', 'anon', true);
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);

  -- 10. Anonymous sees the post in nearby search
  select count(*) into v_count from public.nearby_posts(6.5, 3.37, 2000) where id = v_post.id;
  if v_count = 1 then passed := passed + 1; else failures := failures || 'anon nearby'; end if;

  -- 11. Anonymous gets approximate location only (no address) for the approximate post
  select address, is_exact into v_text, v_bool from public.get_pickup_details(v_approx.id);
  if v_text is null and v_bool = false then passed := passed + 1; else failures := failures || 'anon sees exact address'; end if;

  -- 12. Anonymous can't reserve
  begin
    perform public.reserve_portions(v_post.id, 1);
    failures := failures || 'anon reserve allowed';
  exception when insufficient_privilege then passed := passed + 1;
  end;

  -- 13. Anonymous can't read profiles
  begin
    perform 1 from public.profiles;
    failures := failures || 'anon reads profiles';
  exception when insufficient_privilege then passed := passed + 1;
  end;

  -- ---------- Act as finder ----------
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', finder, 'role', 'authenticated')::text, true);

  -- 14. Finder reserves 2 of 3
  perform public.reserve_portions(v_post.id, 2);
  select portions_left into v_count from public.posts where id = v_post.id;
  if v_count = 1 then passed := passed + 1; else failures := failures || ('reserve count ' || v_count); end if;

  -- 15. Double reservation blocked
  begin
    perform public.reserve_portions(v_post.id, 1);
    failures := failures || 'double reservation';
  exception when others then
    if sqlerrm = 'already_reserved' then passed := passed + 1; else failures := failures || ('double: ' || sqlerrm); end if;
  end;

  -- 16. Finder with reservation sees exact address of approximate post? (reserve it first)
  perform public.reserve_portions(v_approx.id, 1);
  select address, is_exact into v_text, v_bool from public.get_pickup_details(v_approx.id);
  if v_bool then passed := passed + 1; else failures := failures || 'reserver denied exact'; end if;

  -- 17. Finder cannot see other people's profiles
  select count(*) into v_count from public.profiles where id <> finder;
  if v_count = 0 then passed := passed + 1; else failures := failures || 'profiles leak'; end if;

  -- 18. Finder cannot change own role
  begin
    update public.profiles set role = 'admin' where id = finder;
    failures := failures || 'role escalation';
  exception when insufficient_privilege then passed := passed + 1;
  end;

  -- 19. Finder cannot update posts directly (admin only) — silently matches 0 rows
  update public.posts set title = 'Hacked' where id = v_post.id;
  perform set_config('role', 'postgres', true);
  select title into v_text from public.posts where id = v_post.id;
  if v_text = 'Test jollof' then passed := passed + 1; else failures := failures || 'post update allowed'; end if;
  perform set_config('role', 'authenticated', true);

  -- ---------- Act as finder2: over-booking ----------
  perform set_config('request.jwt.claims', json_build_object('sub', finder2, 'role', 'authenticated')::text, true);

  -- 20. Only 1 left: asking for 2 fails
  begin
    perform public.reserve_portions(v_post.id, 2);
    failures := failures || 'overbooking';
  exception when others then
    if sqlerrm = 'not_enough_portions' then passed := passed + 1; else failures := failures || ('overbook: ' || sqlerrm); end if;
  end;

  -- 21. Finder2 can't see finder's reservation
  select count(*) into v_count from public.reservations;
  if v_count = 0 then passed := passed + 1; else failures := failures || 'reservations leak'; end if;

  -- ---------- Finder cancels ----------
  perform set_config('request.jwt.claims', json_build_object('sub', finder, 'role', 'authenticated')::text, true);
  perform public.cancel_reservation(v_post.id);
  select portions_left into v_count from public.posts where id = v_post.id;
  -- 22. Portions returned
  if v_count = 3 then passed := passed + 1; else failures := failures || ('cancel return ' || v_count); end if;

  -- ---------- Reports: 3 reports hide the post ----------
  perform set_config('request.jwt.claims', json_build_object('sub', r1, 'role', 'authenticated')::text, true);
  insert into public.reports (post_id, reporter_id, reason) values (v_post.id, r1, 'spam');
  perform set_config('request.jwt.claims', json_build_object('sub', r2, 'role', 'authenticated')::text, true);
  insert into public.reports (post_id, reporter_id, reason) values (v_post.id, r2, 'spam');
  perform set_config('request.jwt.claims', json_build_object('sub', r3, 'role', 'authenticated')::text, true);
  insert into public.reports (post_id, reporter_id, reason) values (v_post.id, r3, 'spam');

  -- 23. Hidden from others
  select count(*) into v_count from public.posts where id = v_post.id;
  if v_count = 0 then passed := passed + 1; else failures := failures || 'reported post visible'; end if;

  -- 24. Can't report on someone else's behalf
  begin
    insert into public.reports (post_id, reporter_id, reason) values (v_approx.id, r1, 'spam');
    failures := failures || 'report impersonation';
  exception when insufficient_privilege then passed := passed + 1;
  end;

  -- ---------- Giver marks approximate post all gone ----------
  perform set_config('request.jwt.claims', json_build_object('sub', giver, 'role', 'authenticated')::text, true);
  perform public.mark_all_gone(v_approx.id);
  -- 25. No longer in nearby search
  select count(*) into v_count from public.nearby_posts(6.5, 3.37, 2000) where id = v_approx.id;
  if v_count = 0 then passed := passed + 1; else failures := failures || 'all_gone still listed'; end if;

  -- ---------- Expiry ----------
  perform set_config('role', 'postgres', true);
  update public.posts set starts_at = now() - interval '3 hours', ends_at = now() - interval '1 minute'
   where author_id = giver and title = 'Limit 3';
  perform public.expire_posts();
  -- 26. Expired post marked expired
  select count(*) into v_count from public.posts where author_id = giver and title = 'Limit 3' and status = 'expired';
  if v_count = 1 then passed := passed + 1; else failures := failures || 'expiry'; end if;

  -- 27. Giver's shares_count went up
  select shares_count into v_count from public.profiles where id = giver;
  if v_count = 5 then passed := passed + 1; else failures := failures || ('shares_count ' || v_count); end if;

  -- ---------- Demo posts ----------
  perform set_config('role', 'postgres', true);
  select active_now into v_count from public.impact_stats();
  insert into public.posts (title, tags, portions_total, portions_left, public_location, ends_at, is_demo)
  values ('Demo test rice', array['rice'], 5, 5,
          extensions.st_setsrid(extensions.st_makepoint(3.37, 6.5), 4326)::extensions.geography,
          now() + interval '2 hours', true)
  returning * into v_post;

  -- 28. Demo posts don't count as live food on the home page
  if (select active_now from public.impact_stats()) = v_count then passed := passed + 1;
  else failures := failures || 'demo counted in active_now'; end if;

  -- 29. Nobody can reserve a demo post
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', finder2, 'role', 'authenticated')::text, true);
  begin
    perform public.reserve_portions(v_post.id, 1);
    failures := failures || 'demo reservation allowed';
  exception when others then
    if sqlerrm = 'demo_post' then passed := passed + 1; else failures := failures || ('demo: ' || sqlerrm); end if;
  end;

  if cardinality(failures) = 0 then
    raise exception 'ALL PASSED (%)', passed;
  else
    raise exception 'PASSED %, FAILED %: %', passed, cardinality(failures), array_to_string(failures, ' | ');
  end if;
end;
$$;

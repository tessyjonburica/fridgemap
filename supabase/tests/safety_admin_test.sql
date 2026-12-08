-- Phase 7 rule tests: reports, account status, spot suggestions, admin functions.
-- Same shape as rules_test.sql: one DO block that always raises at the end, so
-- every change is rolled back. The message is the report.

do $$
declare
  giver uuid := gen_random_uuid();
  admin_u uuid := gen_random_uuid();
  r1 uuid := gen_random_uuid();
  r2 uuid := gen_random_uuid();
  r3 uuid := gen_random_uuid();
  v_post public.posts;
  v_post2 public.posts;
  v_spot public.spots;
  v_count integer;
  v_text text;
  v_bool boolean;
  v_ts timestamptz;
  passed integer := 0;
  failures text[] := '{}';

begin
  insert into auth.users (id, email, aud, role, raw_user_meta_data)
  values
    (giver,   'giver7@test.local', 'authenticated', 'authenticated', '{"full_name":"Giver"}'),
    (admin_u, 'admin7@test.local', 'authenticated', 'authenticated', '{"full_name":"Admin"}'),
    (r1, 'r17@test.local', 'authenticated', 'authenticated', '{}'),
    (r2, 'r27@test.local', 'authenticated', 'authenticated', '{}'),
    (r3, 'r37@test.local', 'authenticated', 'authenticated', '{}');
  update public.profiles set role = 'admin' where id = admin_u;

  perform set_config('role', 'authenticated', true);

  -- ---------- Giver posts twice ----------
  perform set_config('request.jwt.claims', json_build_object('sub', giver, 'role', 'authenticated')::text, true);
  v_post := public.create_post('Report me', array['rice'], 3, now() + interval '2 hours', 6.5, 3.37);
  v_post2 := public.create_post('Second', array['bread'], 2, now() + interval '2 hours', 6.5, 3.37);

  -- 1. Account status counts posts and isn't blocked
  select posts_last_24h, is_blocked, next_post_at into v_count, v_bool, v_ts from public.my_account_status();
  if v_count = 2 and not v_bool and v_ts is null then passed := passed + 1; else failures := failures || 'account status'; end if;

  -- 2. Can't report your own post
  begin
    perform public.report_post(v_post.id, 'spam');
    failures := failures || 'own report allowed';
  exception when others then
    if sqlerrm = 'own_post' then passed := passed + 1; else failures := failures || ('own report: ' || sqlerrm); end if;
  end;

  -- 3. Non-admin can't use admin functions
  begin
    perform * from public.admin_report_queue();
    failures := failures || 'queue open to users';
  exception when others then
    if sqlerrm = 'forbidden' then passed := passed + 1; else failures := failures || ('queue: ' || sqlerrm); end if;
  end;

  -- ---------- Reports ----------
  perform set_config('request.jwt.claims', json_build_object('sub', r1, 'role', 'authenticated')::text, true);
  -- 4. First report
  v_text := public.report_post(v_post.id, 'no_food', 'Nobody there');
  if v_text = 'reported' then passed := passed + 1; else failures := failures || ('report 1: ' || v_text); end if;
  -- 5. Reporting again is fine, not counted twice
  v_text := public.report_post(v_post.id, 'spam');
  if v_text = 'already_reported' then passed := passed + 1; else failures := failures || ('report again: ' || v_text); end if;
  -- 6. Reporter can see their own report, and only theirs
  select count(*) into v_count from public.reports where post_id = v_post.id;
  if v_count = 1 then passed := passed + 1; else failures := failures || ('own report rows ' || v_count); end if;

  perform set_config('request.jwt.claims', json_build_object('sub', r2, 'role', 'authenticated')::text, true);
  perform public.report_post(v_post.id, 'unsafe');
  -- 7. Two reports: still visible
  select count(*) into v_count from public.nearby_posts(6.5, 3.37, 2000) where id = v_post.id;
  if v_count = 1 then passed := passed + 1; else failures := failures || 'hidden after 2'; end if;

  perform set_config('request.jwt.claims', json_build_object('sub', r3, 'role', 'authenticated')::text, true);
  perform public.report_post(v_post.id, 'spam');
  -- 8. Three reports: hidden
  select count(*) into v_count from public.nearby_posts(6.5, 3.37, 2000) where id = v_post.id;
  if v_count = 0 then passed := passed + 1; else failures := failures || 'not hidden after 3'; end if;
  -- 9. Reporting a hidden post says not_found
  begin
    perform public.report_post(v_post.id, 'spam');
    failures := failures || 'report hidden allowed';
  exception when others then
    if sqlerrm = 'not_found' then passed := passed + 1; else failures := failures || ('report hidden: ' || sqlerrm); end if;
  end;

  -- ---------- Admin ----------
  perform set_config('request.jwt.claims', json_build_object('sub', admin_u, 'role', 'authenticated')::text, true);
  -- 10. Queue shows the post with 3 reports and the author's email
  select report_count, author_email into v_count, v_text from public.admin_report_queue() where post_id = v_post.id;
  if v_count = 3 and v_text = 'giver7@test.local' then passed := passed + 1; else failures := failures || 'queue row'; end if;
  -- 11. Restore puts it back and clears its reports
  perform public.admin_set_post_hidden(v_post.id, false);
  select count(*) into v_count from public.nearby_posts(6.5, 3.37, 2000) where id = v_post.id;
  if v_count = 1 and not exists (select 1 from public.reports where post_id = v_post.id)
    then passed := passed + 1; else failures := failures || 'restore'; end if;
  -- 12. Hide by hand
  perform public.admin_set_post_hidden(v_post2.id, true);
  select status::text into v_text from public.posts where id = v_post2.id;
  if v_text = 'hidden' then passed := passed + 1; else failures := failures || 'manual hide'; end if;
  -- 13. Admins can't be blocked
  begin
    perform public.admin_set_user_blocked(admin_u, true);
    failures := failures || 'admin blocked';
  exception when others then
    if sqlerrm = 'cannot_block_admin' then passed := passed + 1; else failures := failures || ('block admin: ' || sqlerrm); end if;
  end;
  -- 14. Block the giver: their active posts are hidden and search finds them
  perform public.admin_set_user_blocked(giver, true);
  select count(*) into v_count from public.posts where author_id = giver and status = 'active';
  select exists (select 1 from public.admin_search_users('giver7') where is_blocked) into v_bool;
  if v_count = 0 and v_bool then passed := passed + 1; else failures := failures || 'block user'; end if;
  -- 15. Empty search lists blocked people
  select count(*) into v_count from public.admin_search_users(null) where id = giver;
  if v_count = 1 then passed := passed + 1; else failures := failures || 'blocked list'; end if;

  -- ---------- Blocked giver ----------
  perform set_config('request.jwt.claims', json_build_object('sub', giver, 'role', 'authenticated')::text, true);
  -- 16. Status says blocked
  select is_blocked into v_bool from public.my_account_status();
  if v_bool then passed := passed + 1; else failures := failures || 'status blocked'; end if;
  -- 17. Blocked can't suggest spots
  begin
    perform public.suggest_spot('Blocked fridge', 'fridge', 6.5, 3.37);
    failures := failures || 'blocked suggested';
  exception when others then
    if sqlerrm = 'blocked' then passed := passed + 1; else failures := failures || ('blocked suggest: ' || sqlerrm); end if;
  end;

  -- ---------- Spot suggestions ----------
  perform set_config('request.jwt.claims', json_build_object('sub', r1, 'role', 'authenticated')::text, true);
  -- 18. Suggest a spot: pending, visible to its suggester
  v_spot := public.suggest_spot('Test fridge', 'fridge', 6.51, 3.38, '1 Test Rd', 'Yaba', 'Daily 8am to 8pm', 'Outside the shop');
  select count(*) into v_count from public.spots where id = v_spot.id and status = 'pending';
  if v_count = 1 then passed := passed + 1; else failures := failures || 'suggest'; end if;
  -- 19. Not in public spot search yet
  select count(*) into v_count from public.nearby_spots(6.51, 3.38, 2000) where id = v_spot.id;
  if v_count = 0 then passed := passed + 1; else failures := failures || 'pending spot public'; end if;
  -- 20. Three a day
  perform public.suggest_spot('Test fridge 2', 'fridge', 6.51, 3.38);
  perform public.suggest_spot('Test fridge 3', 'fridge', 6.51, 3.38);
  begin
    perform public.suggest_spot('Test fridge 4', 'fridge', 6.51, 3.38);
    failures := failures || 'spot limit';
  exception when others then
    if sqlerrm = 'rate_limited' then passed := passed + 1; else failures := failures || ('spot limit: ' || sqlerrm); end if;
  end;
  -- 21. Users can't approve
  begin
    perform public.admin_set_spot_status(v_spot.id, 'approved');
    failures := failures || 'user approved';
  exception when others then
    if sqlerrm = 'forbidden' then passed := passed + 1; else failures := failures || ('user approve: ' || sqlerrm); end if;
  end;

  perform set_config('request.jwt.claims', json_build_object('sub', admin_u, 'role', 'authenticated')::text, true);
  -- 22. Admin sees it in the queue and approves it; then it's public
  select count(*) into v_count from public.admin_spot_queue() where id = v_spot.id and status = 'pending';
  perform public.admin_set_spot_status(v_spot.id, 'approved');
  select count(*) + v_count into v_count from public.nearby_spots(6.51, 3.38, 2000) where id = v_spot.id;
  if v_count = 2 then passed := passed + 1; else failures := failures || 'approve spot'; end if;

  if cardinality(failures) = 0 then
    raise exception 'ALL PASSED (%)', passed;
  else
    raise exception 'PASSED %, FAILED %: %', passed, cardinality(failures), array_to_string(failures, ' | ');
  end if;
end;
$$;

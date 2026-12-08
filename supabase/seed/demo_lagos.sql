-- Demo data for development: Lagos.
-- Every row is marked is_demo = true and named "Demo …", so nobody mistakes it
-- for a real place. Locations are neighbourhood centres, not real businesses.
-- Remove before launch:  select public.remove_demo_data();

-- Keeps demo posts alive while we build (they would otherwise expire).
create or replace function public.refresh_demo_posts()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.posts
     set status = 'active',
         starts_at = now() - (random() * interval '90 minutes'),
         ends_at = now() + interval '1 hour' + (random() * interval '5 hours'),
         portions_left = greatest(1, floor(portions_total * (0.3 + random() * 0.7)))::integer
   where is_demo;
$$;

create or replace function public.remove_demo_data()
returns void
language sql
security definer
set search_path = ''
as $$
  select cron.unschedule('fridgemap-refresh-demo')
   where exists (select 1 from cron.job where jobname = 'fridgemap-refresh-demo');
  delete from public.posts where is_demo;
  delete from public.spots where is_demo;
  drop function if exists public.refresh_demo_posts();
$$;

revoke execute on function public.refresh_demo_posts() from public, anon, authenticated;
revoke execute on function public.remove_demo_data() from public, anon, authenticated;

-- Start clean so this file can be re-run.
delete from public.posts where is_demo;
delete from public.spots where is_demo;

-- ---------- Spots ----------
insert into public.spots (name, description, kind, location, address, area_label, hours_text, status, is_demo) values
  ('Demo: Yaba Community Fridge', 'A shared fridge anyone can stock or take from.', 'fridge',
   extensions.st_setsrid(extensions.st_makepoint(3.3711, 6.5095), 4326)::extensions.geography,
   'Near Yaba bus stop', 'Yaba', 'Open 24 hours', 'approved', true),
  ('Demo: Surulere Food Bank', 'Weekly grocery packs for families.', 'food_bank',
   extensions.st_setsrid(extensions.st_makepoint(3.3539, 6.5005), 4326)::extensions.geography,
   'Off Adeniran Ogunsanya', 'Surulere', 'Sat 10am – 2pm', 'approved', true),
  ('Demo: Ikeja Sharing Shelf', 'Bread and pastries every evening.', 'restaurant',
   extensions.st_setsrid(extensions.st_makepoint(3.3515, 6.6018), 4326)::extensions.geography,
   'Allen Avenue area', 'Ikeja', 'Daily after 7pm', 'approved', true),
  ('Demo: Lekki Church Pantry', 'Hot meals after Sunday service.', 'church',
   extensions.st_setsrid(extensions.st_makepoint(3.4723, 6.4478), 4326)::extensions.geography,
   'Lekki Phase 1', 'Lekki Phase 1', 'Sun 1pm – 3pm', 'approved', true),
  ('Demo: Gbagada Street Fridge', 'Neighbourhood fridge outside the estate gate.', 'fridge',
   extensions.st_setsrid(extensions.st_makepoint(3.3890, 6.5550), 4326)::extensions.geography,
   'Gbagada Phase 2 gate', 'Gbagada', 'Open 24 hours', 'approved', true);

-- ---------- Posts (drops and spot updates) ----------
do $$
declare
  r record;
  v_post_id uuid;
  v_point extensions.geography;
begin
  for r in
    select * from (values
      ('Jollof rice & chicken from a birthday party', array['rice','cooked_meal'], 30, 3.3600, 6.5080, 'Yaba', 'exact', null::text),
      ('Fresh bread loaves, baked this morning', array['bread','pastries'], 20, 3.3515, 6.6018, 'Ikeja', 'exact', 'Demo: Ikeja Sharing Shelf'),
      ('Fried rice and moi moi trays after an office event', array['rice','cooked_meal'], 45, 3.4219, 6.4281, 'Victoria Island', 'approximate', null),
      ('Bananas and oranges, a full crate', array['fruit'], 25, 3.3436, 6.5530, 'Oshodi', 'exact', null),
      ('Egusi soup and pounded yam, home cooked', array['soup_stew','cooked_meal'], 8, 3.3672, 6.5726, 'Maryland', 'approximate', null),
      ('Bottled water and soft drinks from a wedding', array['drinks'], 60, 3.5852, 6.4698, 'Ajah', 'exact', null),
      ('Rice, beans and garri grocery packs', array['groceries','rice'], 15, 3.3539, 6.5005, 'Surulere', 'exact', 'Demo: Surulere Food Bank'),
      ('Meat pies and sausage rolls, end of day', array['pastries','snacks'], 18, 3.4011, 6.4497, 'Obalende', 'exact', null),
      ('Fresh tomatoes, peppers and onions', array['vegetables'], 12, 3.2833, 6.4667, 'Festac', 'approximate', null),
      ('Shared fridge just restocked: yoghurt, bread, fruit', array['bread','fruit','drinks'], 20, 3.3890, 6.5550, 'Gbagada', 'exact', 'Demo: Gbagada Street Fridge'),
      ('Ofada rice and ayamase from a naming ceremony', array['rice','cooked_meal','soup_stew'], 35, 3.5105, 6.6194, 'Ikorodu', 'exact', null),
      ('Baby formula and cereal, unopened', array['baby_food','groceries'], 6, 3.4723, 6.4478, 'Lekki Phase 1', 'approximate', null)
    ) as t(title, tags, portions, lng, lat, area, mode, spot_name)
  loop
    v_point := extensions.st_setsrid(extensions.st_makepoint(r.lng, r.lat), 4326)::extensions.geography;

    insert into public.posts (
      spot_id, kind, title, tags, portions_total, portions_left,
      public_location, area_label, location_mode, starts_at, ends_at, is_demo
    ) values (
      (select id from public.spots where name = r.spot_name),
      case when r.spot_name is null then 'drop' else 'spot_update' end::public.post_kind,
      r.title, r.tags, r.portions, r.portions,
      case when r.mode = 'approximate'
           then extensions.st_project(v_point, 150 + random() * 200, random() * 2 * pi())
           else v_point end,
      r.area, r.mode::public.location_mode, now(), now() + interval '4 hours', true
    )
    returning id into v_post_id;

    insert into public.post_private (post_id, exact_location, exact_address, pickup_instructions)
    values (v_post_id, v_point, 'Demo address, ' || r.area, 'This is demo data.');
  end loop;
end;
$$;

select public.refresh_demo_posts();

-- Refresh every 30 minutes during development.
select cron.schedule('fridgemap-refresh-demo', '*/30 * * * *', $$select public.refresh_demo_posts()$$);

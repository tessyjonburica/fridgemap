-- Expiry job, realtime and photo storage.

-- ---------- Expiry ----------
-- Queries already filter on ends_at, so stale posts never show even if this runs late.
create or replace function public.expire_posts()
returns integer
language sql
security definer
set search_path = ''
as $$
  with updated as (
    update public.posts
       set status = 'expired'
     where status = 'active' and ends_at <= now()
    returning 1
  )
  select count(*)::integer from updated
$$;
revoke execute on function public.expire_posts() from public, anon, authenticated;

select cron.schedule('fridgemap-expire-posts', '*/5 * * * *', $$select public.expire_posts()$$);

-- ---------- Realtime ----------
-- Only posts and spots are broadcast. post_private is never added.
alter publication supabase_realtime add table public.posts, public.spots;

-- ---------- Photo storage ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('post-photos', 'post-photos', true, 2097152, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

-- Uploads go to <user id>/<file>; only the owner can add or remove their files.
create policy "post-photos: upload own folder" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'post-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy "post-photos: delete own" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'post-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

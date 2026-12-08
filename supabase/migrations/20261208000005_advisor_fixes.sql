-- Advisor follow-ups.
-- current_user_can_act() is only called inside other SECURITY DEFINER functions
-- (which run as the owner), so it doesn't need to be callable through the API.
revoke execute on function public.current_user_can_act() from authenticated;

-- Indexes for foreign keys used in deletes/joins.
create index if not exists reports_reporter_idx on public.reports (reporter_id);
create index if not exists spots_suggested_by_idx on public.spots (suggested_by);

-- Notes on remaining advisor items (intentional):
-- * post_private has RLS on and no policies: it is only readable via get_pickup_details().
-- * SECURITY DEFINER functions callable by users: this is the design. Each one checks
--   auth.uid(), blocked status and ownership itself, and is covered by supabase/tests.

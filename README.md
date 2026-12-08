# FridgeMap

**Free food, right around the corner.** FridgeMap is a live map of free food nearby. Anyone with extra food can share it in seconds. Anyone who needs food can find what's close, reserve a portion and collect it. Posts expire on their own, so the map stays current.

> 🚧 In development. See [PLAN.md](PLAN.md) for the version 1 plan.

## Stack

Next.js (App Router) · TypeScript · Tailwind CSS v4 · Supabase (Postgres + PostGIS, Auth, Realtime, Storage) · MapLibre · Vercel

## Run locally

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Database

Supabase project `fridgemap`. Schema lives in [`supabase/migrations`](supabase/migrations):

- **Tables:** `profiles`, `spots`, `posts`, `post_private` (exact addresses, never broadcast), `reservations`, `reports`
- **Functions:** `nearby_posts`, `nearby_spots`, `create_post`, `update_post`, `mark_all_gone`, `reserve_portions` (row-locked, no over-booking), `cancel_reservation`, `get_pickup_details`, `impact_stats`
- **Security:** row-level security on every table; all writes go through functions that check the signed-in user
- **Jobs:** `pg_cron` expires posts every 5 minutes
- **Tests:** [`supabase/tests/rules_test.sql`](supabase/tests/rules_test.sql), 27 checks that run and roll back

Demo data for Lagos: [`supabase/seed/demo_lagos.sql`](supabase/seed/demo_lagos.sql). Remove before launch with `select public.remove_demo_data();`.

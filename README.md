# FridgeMap

**Free food, right around the corner.** FridgeMap is a live map of free food nearby. Anyone with extra food (party leftovers, a bakery's end-of-day bread, a community fridge that was just stocked) can share it in seconds. Anyone who needs food can find what's close, reserve a portion and go and collect it. Posts expire on their own, so the map stays current.

**Live:** https://fridgemap-green.vercel.app · **Demo video:** [docs/demo.mp4](docs/demo.mp4) (50 s, phone) · **Plan:** [PLAN.md](PLAN.md)

## What it does

| Who | Journey |
|---|---|
| Finder | Open the map → food near me → open a post → **I'm coming** (1–4 portions) → exact address and directions → collect. Browsing never needs an account. |
| Giver | **Share food** → tap food stickers, portions → pickup window (30 min to 8 h) → pin on the map, exact or "only people who reserve" → post. Watch portions drop live, then **All gone**. |
| Anyone | Report a bad post in two taps. Three reports hide it automatically. Suggest a community fridge or food bank. |
| Admin | `/admin`: review reports, hide or restore posts, block accounts, approve suggested spots. |

Rules the database enforces: one reservation per person per post, never over-booked (row lock), five posts per person a day, blocked accounts can't post or reserve, and an approximate post's exact address is only returned to its giver and to people who reserved.

## Architecture

```mermaid
flowchart LR
  subgraph Phone["Browser (phone or desktop)"]
    UI["Next.js pages<br/>React 19 + Tailwind"]
    MapLibre["MapLibre GL map"]
    RQ["TanStack Query<br/>live counts + polling fallback"]
    Shrink["Photo shrink<br/>1200px WebP"]
  end

  subgraph Vercel["Vercel (region dub1)"]
    RSC["Server Components<br/>+ Partial Prerendering"]
    Actions["Server Actions<br/>createPost, suggestSpot"]
    Proxy["proxy.ts<br/>session refresh, protected pages"]
    OG["Link preview images<br/>/p/[id]/opengraph-image"]
  end

  subgraph Supabase["Supabase (eu-west-1)"]
    Auth["Auth<br/>email magic link"]
    PG[("Postgres + PostGIS<br/>RLS on every table")]
    Fn["SQL functions<br/>nearby_posts, reserve_portions,<br/>get_pickup_details, report_post, admin_*"]
    RT["Realtime<br/>posts changes"]
    Store["Storage<br/>post-photos bucket"]
    Cron["pg_cron<br/>expire posts every 5 min"]
  end

  OFM["OpenFreeMap<br/>vector tiles"]
  Photon["Photon (OSM)<br/>address search"]

  UI --> RSC
  UI --> Actions
  RSC --> Proxy
  RSC -- "anon reads" --> PG
  Actions -- "as the user" --> Fn
  UI -- "rpc as the user" --> Fn
  Fn --> PG
  Cron --> PG
  PG --> RT
  RT -- "websocket" --> RQ
  Shrink -- "upload" --> Store
  UI --> Auth
  MapLibre --> OFM
  UI --> Photon
  OG --> PG
```

- **Reads** for public pages (post, spot, landing numbers) run on the server as the `anon` role, so row-level security still applies. The map list calls `nearby_posts` / `nearby_spots` from the browser (GiST spatial index, nearest first).
- **Writes** all go through SQL functions that check the signed-in user (`create_post`, `reserve_portions`, `cancel_reservation`, `mark_all_gone`, `report_post`, `suggest_spot`, `admin_*`). No table accepts direct inserts from clients.
- **Exact addresses** live in `post_private`, which has no read policy and isn't in the Realtime publication. The only way out is `get_pickup_details`, which checks giver-or-reserved.
- **Live updates:** the map, post page and `/me` subscribe to `postgres_changes` on `posts`; a slow poll (60–120 s) catches anything missed.
- **Expiry:** `pg_cron` marks posts expired every 5 minutes, and every query also filters on `ends_at`, so a late job never shows stale food.
- **Speed on cheap phones:** pages are prerendered shells with the data streamed in; the map list is in the first paint; MapLibre (the biggest script, ~300 KB) loads only on `/map` and, on detail pages, only when the map scrolls into view; photos are shrunk in the browser before upload; Vercel functions run in Dublin next to the database.

## Project structure

```
src/app/            routes: (marketing) map p/[id] s/[id] share me signin suggest-spot admin auth
src/components/     ui/ map/ posts/ stickers/ marketing/ safety/ auth/ layout/
src/lib/            supabase/ queries/ validation/ (Zod, shared by form and server) map/ reservations/ safety
src/hooks/          useRealtimePosts, useGeolocation, useSessionUser, useNow, ...
supabase/           migrations/ (schema, functions, RLS, cron) seed/ tests/ (SQL rule tests)
tests/e2e/          Playwright journeys + accessibility checks, and a local Supabase stand-in (mock/)
```

## Run locally

```bash
npm install
cp .env.example .env.local   # fill in the Supabase URL and publishable key
npm run dev
```

Then open http://localhost:3000.

| Variable | What it's for |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase project (Project Settings → API Keys) |
| `NEXT_PUBLIC_SITE_URL` | Optional. Public URL for share links and previews (defaults to the Vercel URL) |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Optional. Contact address shown on the site |
| `NEXT_PUBLIC_MAP_STYLE_URL` | Optional. Map style to use instead of OpenFreeMap's Positron |

Sign-in links need Supabase → Authentication → URL Configuration: Site URL set to the live URL, and `…/auth/callback` (plus preview and localhost URLs) in Redirect URLs.

## Tests

| Command | What it covers |
|---|---|
| `npm run test:e2e` | Playwright on a phone (Pixel 7) and desktop: find food → sign in → reserve → see the exact address → cancel; the same with the keyboard only; share food in three steps → All gone; axe WCAG 2.1 AA checks on 12 pages. Builds the app and points it at `tests/e2e/mock/supabase.mjs`, a small in-memory stand-in for Supabase, so it needs no network or keys. |
| `npm run lint`, `npx next typegen && npx tsc --noEmit` | ESLint and strict TypeScript |
| `supabase/tests/*.sql` | 49 checks of the security rules (over-booking, address privacy, limits, reports, admin), run inside a transaction that rolls back. Paste into the Supabase SQL editor. |

CI (`.github/workflows/ci.yml`) runs type checks, lint and the Playwright suite on every pull request.

## Search, AI and icons

- Site name, pitch, keywords and the list of public pages live in `src/lib/site.ts`. The site address comes from `NEXT_PUBLIC_SITE_URL` (falls back to Vercel's production URL), so a custom domain is one env var.
- Generated by Next.js from `src/app`: `/sitemap.xml` (public pages + approved real spots, refreshed hourly), `/robots.txt` (search engines and AI crawlers welcome; `/admin`, `/me`, sign-in, share and other private pages blocked), `/manifest.webmanifest`, `/llms.txt` (plain summary for AI assistants), default share image `/opengraph-image`, and JSON-LD (organisation, website, web app, FAQ, spots as places).
- Favicons and app icons come from the fridge sticker. After changing the logo run `node scripts/generate-icons.mjs`.

## Database

Supabase project `fridgemap`. Schema lives in [`supabase/migrations`](supabase/migrations):

- **Tables:** `profiles`, `spots`, `posts`, `post_private` (exact addresses, never broadcast), `reservations`, `reports`
- **Functions:** `nearby_posts`, `nearby_spots`, `create_post`, `update_post`, `mark_all_gone`, `reserve_portions` (row-locked, no over-booking), `cancel_reservation`, `get_pickup_details`, `impact_stats`, `report_post`, `my_account_status`, `suggest_spot`, `admin_*`
- **Security:** row-level security on every table; all writes go through functions that check the signed-in user
- **Jobs:** `pg_cron` expires posts every 5 minutes

Demo data for Lagos: [`supabase/seed/demo_lagos.sql`](supabase/seed/demo_lagos.sql). Remove before launch with `select public.remove_demo_data();`.

To make someone an admin (they must sign in once first): `update public.profiles set role = 'admin' where id = '<user id>';`

## MCP server

[`mcp/`](mcp) is a small [Model Context Protocol](https://modelcontextprotocol.io) server that lets AI assistants (Claude, Cursor and any other MCP client) find free food and community fridges near a place in Lagos. Its four tools are read-only; reserving stays in the app. It reads the same public data a signed-out visitor sees, using the publishable key, so row-level security still applies and exact addresses never leave the database.

It is a separate package with its own `package.json`, and the Next.js app doesn't build, lint or type-check it:

```bash
cd mcp
npm install
npm test           # vitest
npm run typecheck  # tsc --noEmit
npm run build      # writes dist/
```

Setup for each assistant and the list of tools are in [`mcp/README.md`](mcp/README.md).

## Stack

Next.js 16 (App Router, Partial Prerendering) · TypeScript · Tailwind CSS v4 · Motion · Supabase (Postgres + PostGIS, Auth, Realtime, Storage, pg_cron) · MapLibre GL + OpenFreeMap · Photon · TanStack Query · react-hook-form + Zod · Playwright + axe · Vercel

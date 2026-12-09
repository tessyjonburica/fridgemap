# FridgeMap — Version 1 plan

> Working name. A live map of free food nearby. Anyone can share food in seconds; anyone who needs food can find it, reserve a portion and collect it.

## Brief

- **Use cases (year-round):** party and event leftovers, bakery and restaurant end-of-day surplus, community fridges, church and NGO food drives, home cooks with extra. Festive periods are one strong example, not the whole idea.
- **Goals:** usable by anyone on a cheap phone, friendly, genuinely helpful, beautiful (warm-sticker-ui skill).
- **Online only.** No offline mode in v1.
- **Not in v1:** offline mode, notifications, recurring posts, host dashboards, chat, payments, delivery, native apps, SMS or USSD access.

## Users and main journeys

| User | Journey | Target |
|---|---|---|
| Finder | Open app → food near me → open post → "I'm coming" → directions → collect | Under 30s to reserve. Browsing needs no account. |
| Giver | "Share food" → tap food tags → portions → pickup window → location → post | Under 30s to post |
| Giver after posting | Watch portions drop → "All gone" → thank-you moment | One tap |
| Anyone | Report a bad post | Two taps |
| Admin | Review reports → hide post or block user; approve spots | `/admin` |

## Product rules

- **Drop:** one-off food. The giver picks a pickup window of 30 minutes to 8 hours. It disappears when the window ends or the giver marks it all gone.
- **Spot:** a place that regularly has food (fridge, food bank, church, restaurant). Anyone can suggest one; an admin approves it. Givers post a "just stocked" update to a spot, and that update follows the same rules as a drop.
- **Reservations:** one per person per post, 1–4 portions, can be cancelled, never over-booked.
- **Location privacy:** exact or approximate. With approximate, the public pin is shifted about 300m, and the exact address is shown only to the author and to people who reserved.
- **Limits:** 5 posts per user per day. A post reported by 3 different people is hidden automatically. Blocked users can't post or reserve.
- **Wording:** "Free food nearby", "I'm coming", "All gone, thank you!". Never "needy" or "charity".

## Tech stack

| Area | Choice |
|---|---|
| Framework | Next.js (App Router) + TypeScript (strict) |
| Styling | Tailwind CSS v4, tokens from the warm-sticker-ui skill |
| Motion | Motion (Framer Motion) |
| Database | Supabase Postgres + PostGIS |
| Auth | Supabase Auth: email magic link + Google |
| Live updates | Supabase Realtime |
| Photos | Supabase Storage, shrunk in the browser first (WebP, about 1200px) |
| Map | MapLibre GL via react-map-gl + OpenFreeMap tiles, recolored cream and green |
| Address search | Photon (OpenStreetMap) |
| Forms and validation | react-hook-form + Zod (one shared schema) |
| Data loading | Server Components + Server Actions; TanStack Query for live client data |
| Testing | Vitest, Playwright, SQL tests for security rules |
| Quality | ESLint, Prettier, generated database types |
| Hosting | Vercel + Supabase free tier |
| Analytics | Vercel Analytics |

## Pages

| Route | Purpose |
|---|---|
| `/` | Landing page in the sticker style: hero, how it works, who it's for, live impact numbers, FAQ, call to action |
| `/map` | Main app: full-screen map with pins + bottom sheet listing food nearby, with filters |
| `/p/[id]` | Post detail: shareable, with a WhatsApp/X link preview image |
| `/s/[id]` | Spot detail and its latest updates |
| `/share` | 3-step posting flow (sign-in required) |
| `/me` | My posts (live counts, edit, extend, all gone) and my reservations |
| `/signin` | Magic link + Google |
| `/suggest-spot` | Suggest a spot |
| `/admin` | Reports, hide posts, block users, approve spots |
| `/safety`, `/terms`, `/privacy`, `/about` | Food-safety guidance and legal pages |

## Data model

```
profiles      id (=auth user), display_name, avatar_url, role (user|admin),
              is_blocked, shares_count, created_at

spots         id, name, description, kind (fridge|food_bank|church|restaurant|other),
              location geography(Point), address, hours_text,
              status (pending|approved|rejected), suggested_by, created_at

posts         id, author_id, spot_id (nullable), kind (drop|spot_update),
              title, tags text[], note, photo_path,
              portions_total, portions_left,
              public_location geography(Point), area_label,
              location_mode (exact|approximate),
              starts_at, ends_at, status (active|all_gone|expired|hidden),
              created_at

post_private  post_id, exact_location geography(Point), exact_address, pickup_instructions

reservations  id, post_id, user_id, portions, status (active|cancelled|collected),
              created_at, unique(post_id, user_id)

reports       id, post_id, reporter_id, reason, note, created_at,
              unique(post_id, reporter_id)
```

**Database functions and jobs**
- `nearby_posts(lat, lng, radius_m, filters)`: active posts by distance, using a GiST spatial index.
- `reserve_portions(post_id, n)`: locks the row, so the last portion can't be taken twice.
- `cancel_reservation(id)`: returns the portions.
- `get_pickup_details(post_id)`: returns the exact address only to the author or to someone who reserved.
- Triggers: auto-hide a post at 3 reports; enforce 5 posts per user per day; keep `shares_count` up to date.
- `pg_cron` every 5 minutes marks posts as expired. Queries also filter on `ends_at`, so nothing stale shows even if the job runs late.

**Row-level security:** anyone can read active public posts and approved spots. Only the author can edit a post. People can only see their own reservations. `post_private` is readable only through `get_pickup_details`. Only admins can moderate.

`post_private` is its own table so the exact address can never leak through a Realtime broadcast.

## Design (warm-sticker-ui)

- Cream `#FFFDF2`, deep green `#0F3934`, leaf green `#7AD371`, Questrial font, pill buttons, 24px cards.
- Map: cream base, soft green parks, muted roads. Sticker-style pins colored by freshness.
- Bottom sheet that can be dragged on mobile; side panel on desktop.
- Post cards: pastel background per food type, food stickers, portions bar, countdown.
- Motion: new pins pop in, portion counts tick down, the sheet springs, a sticker burst plays on "All gone".
- Friendly empty, loading and error states. Mobile-first, large tap targets, AA contrast, reduced-motion support.

## Project structure

```
app/            (marketing) map p/[id] s/[id] share me signin suggest-spot admin (legal) api/og
components/     ui/ map/ posts/ stickers/
lib/            supabase/ geo/ validation/ utils/
hooks/          useNearbyPosts useRealtimePosts useGeolocation
supabase/       migrations/ seed.sql tests/
styles/         tokens.css
tests/          unit/ e2e/
```

## Build phases

| # | Phase | Done when | Days |
|---|---|---|---|
| 0 | Setup | Next.js + TS + Tailwind + tokens, Supabase linked, lint/format, Vercel preview deploy | 1 |
| 1 | Database | Tables, PostGIS, RLS, functions, triggers, cron, seed data, generated types | 2 |
| 2 | Design system | Buttons, cards, chips, sheet, stickers, empty/loading states | 1–2 |
| 3 | Map + nearby list | Map, pins, sheet, filters, "use my location" + address search | 2–3 |
| 4 | Post and spot pages | Detail pages, countdown, directions, WhatsApp share, link preview images | 1–2 |
| 5 | Auth + share flow | Sign-in, 3-step posting, photo shrinking, location privacy | 2 |
| 6 | Reservations + live updates | "I'm coming", cancel, live counts, live pins, My posts, All gone | 2 |
| 7 | Safety + admin | Reports, auto-hide, limits, admin page, spot suggestions | 1–2 |
| 8 | Landing + legal | Sticker-style landing page, impact numbers, FAQ, legal and safety pages | 1–2 |
| 9 | Polish + launch | Accessibility, speed on 3G, tests, README + architecture diagram, demo video, production deploy | 2 |

About 2.5–3 weeks in total. Phases 0–6 give a usable version in about 10 days.

## Definition of done

- A finder reserves food in under 30s; a giver posts in under 30s.
- Portions can't be over-booked under concurrent taps.
- Exact addresses are never exposed to people who shouldn't see them (tested).
- Expired posts never show.
- Lighthouse mobile performance ≥ 90; keyboard and screen-reader friendly; AA contrast.
- Key journeys covered by Playwright tests; security rules covered by SQL tests.
- Live on a public URL with a README, architecture diagram and demo video.

## Risks

| Risk | Plan |
|---|---|
| Empty map at launch | Seed real spots; "Suggest a spot" form; friendly empty state |
| Fake or bad posts | Sign-in to post, daily limits, reports with auto-hide, admin blocking |
| Food safety | Giver checklist, safety page, short pickup windows for cooked food |
| Giver privacy | Approximate location; exact address only for people who reserved |
| No-shows hogging portions | Max 4 portions per reservation, reservations end with the window, giver sees the count |
| Free-tier limits | Shrunk images, indexed queries |

## Open decisions

- [x] Name: FridgeMap
- [x] Launch city: Lagos by default; works anywhere. Demo data only until launch.
- [x] Supabase: project `fridgemap` (Teslim org, eu-west-1)
- [x] Project location: `C:\Users\USER\Desktop\fridgemap`
- [x] Sign-in: email magic link only for now
- [x] GitHub: private repo, deployed on Vercel

## Progress (updated 2026-12-09)

- [x] Phase 0: setup (Next.js 16, Tailwind v4, sticker tokens, GitHub, Vercel)
- [x] Phase 1: database (migrations in `supabase/migrations`, 27 rule tests pass, Lagos demo data)
- [x] Phase 2: design system (`/design` showcase)
- [x] Phase 3: map + nearby list. Checked in a browser (Playwright, 1440×900 and 390×844) with real Supabase
  data replayed and a stand-in base map, because the cloud machine couldn't reach Supabase or OpenFreeMap.
  Fixed: MapLibre's worker never loaded under Turbopack (no streets or water drew), map now centres in the
  space beside the panel / above the sheet, a spot with a "just stocked" post no longer shows two pins,
  lists sort by the distance shown on the cards, tapping a pin on a phone scrolls its card into view.
  Still to see on a real phone: the recoloured OpenFreeMap streets and live Photon search.
- [x] Phase 4: post and spot pages. Branch `claude/project-thread-b9jap2` (PR into `main` after phase 3).
  `/p/[id]`: sticker or photo hero, live countdown and portions (refreshes every 30s), pickup window,
  directions (Google Maps), approximate-area note, giver's note, link to its spot, WhatsApp / X / copy
  sharing, food-safety line. `/s/[id]`: details, hours, directions, "food here now" and earlier updates.
  Both have link preview images (`opengraph-image.tsx`) and a friendly not-found page. On `/map` the
  selected card gets a "See details" button. Checked at 390×844 and 1440×900 against a local mock of the
  Supabase API. "I'm coming" is shown disabled until phase 6.
  Set `NEXT_PUBLIC_SITE_URL` on Vercel once there's a custom domain (falls back to the Vercel URL).
- [x] Phase 5: auth + share flow. Branch `claude/project-thread-l9e7ia`.
  `/signin`: email magic link (no password), "check your email" screen with a 60s resend, friendly errors.
  `/auth/callback` accepts both `?code=` (PKCE, the default email template) and `?token_hash=&type=`;
  `/auth/signout` is POST only. The proxy sends signed-out visitors from `/share` to `/signin?next=/share`.
  Account button (initial + sign out) in the map and page headers.
  `/share`: 3 steps. Food (tag stickers, name filled in from the tags, portions stepper, optional photo
  and note), Time (30 min to 8 h, shows the end time, cooked-food warning past 4 h, food-safety tick),
  Place (map with a fixed centre pin, address search, "use my location", exact vs "only people who
  reserve" with a ~300 m circle, area name filled in from Photon reverse lookup, private address and
  pickup instructions). One Zod schema (`src/lib/validation/post.ts`) checks the form and the
  `createPost` server action, which calls `create_post()`; the end time uses the server clock. Photos are
  shrunk in the browser to 1200px WebP (JPEG fallback, under 2 MB, EXIF dropped) and uploaded to
  `post-photos/<user id>/`. Typed details survive a reload (local draft, 24 h). After posting, the post
  page shows a "Your food is live" banner with share buttons.
  Checked at 412×915 (Pixel 7) and 1440×900 with Playwright against a local stand-in for Supabase,
  Photon and the map tiles (sign-in → link → 3 steps → photo upload → post page, no console errors).
  **Needs doing in Supabase once:** Authentication → URL Configuration: Site URL
  `https://fridgemap-green.vercel.app`, and Redirect URLs `https://fridgemap-green.vercel.app/auth/callback`,
  `https://*-tessyjonburicas-projects.vercel.app/**` (previews) and
  `http://localhost:3000/auth/callback`. Without this the email link goes to the wrong place.
- [x] Phase 6: reservations + live updates. Branch `claude/project-thread-0u9eld`. No database changes: it uses
  the `reserve_portions`, `cancel_reservation`, `mark_all_gone`, `update_post` and `get_pickup_details`
  functions and the Realtime publication on `posts` from phase 1.
  `/p/[id]`: "I'm coming" with a 1–4 portions stepper (never more than are left). Signed out, it goes to
  `/signin?next=/p/<id>`. After reserving: "N portions saved for you" card with a sticker burst, the exact
  address and pickup instructions (also for approximate posts), directions to the exact spot, and a
  two-tap cancel. Friendly messages for every error code (e.g. someone took the last portion). The giver
  sees "This is your food", how many portions are reserved, and All gone (confirm, then a thank-you burst).
  Live: the post page, `/me` and the map subscribe to `postgres_changes` on `posts` (RLS still applies;
  `post_private` is not published). Counts and pins update in place; new posts trigger one batched
  refetch and their pins pop in. Slow polling (60–120 s) stays as a fallback.
  `/me` ("My food", sign-in required, linked from the account menu): reservations you're picking up
  (pickup details, cancel) and your posts with live portions, reserved count, +30 min / +1 h (capped at
  8 h from now) and All gone, plus earlier posts. The phone map header now has the account button.
  Checked at 412×915 (Pixel 7) and 1440×900 with Playwright against a local stand-in for Supabase,
  including its Realtime socket: reserve, live drop on another screen, cancel, map pin count, extend,
  All gone, no console errors. Still to see with the real Supabase: Realtime on the preview deploy.
  Not done here: editing a post's title/tags/note from `/me` (only the window can be changed).
- [x] Phase 7: safety + admin. Branch `claude/project-thread-w0a7b4` (PR 5, merged 2026-12-08). Migration applied on
  Supabase 2026-12-08 (by Teslim in the SQL editor).
  Database: `supabase/migrations/20261208000006_safety_admin.sql` adds `report_post` (one report per person,
  reporting twice is fine), a "read own" policy on `reports`, `my_account_status` (blocked, admin, posts in the
  last 24 h and when the next one is allowed), `suggest_spot` (3 a day, starts `pending`) and admin functions
  `admin_report_queue`, `admin_set_post_hidden` (putting a post back clears its reports), `admin_dismiss_reports`,
  `admin_search_users`, `admin_set_user_blocked` (admins can't be blocked), `admin_spot_queue`,
  `admin_set_spot_status`. The 3-report auto-hide trigger is from phase 1. Tests: `supabase/tests/safety_admin_test.sql` (22).
  `/p/[id]`: "Report a problem" → tap a reason (two taps), then "Thanks, you reported this"; a hidden post shows
  "hidden after reports". Not shown to the giver, on demo posts or to blocked accounts.
  Limits: `/share` shows a "You've shared 5 times today" card with the time you can share again; blocked accounts
  get an "Your account is paused" card on `/share`, `/suggest-spot`, `/me` and instead of "I'm coming".
  `/admin` (admins only, others see a friendly "for the FridgeMap team" page): Reports (hidden posts first; put
  back, hide, looks fine, block giver with a second tap), Spots (approve, reject, undo), People (search by name
  or email; empty search lists blocked people). Account menu gets "Suggest a spot" and, for admins, "Admin".
  `/suggest-spot` (sign-in required): name, kind, pin with address search / "I'm there now", area filled in from
  the pin, hours, address, notes, then a thank-you screen. `/me` lists your suggestions and their status.
  Checked at 412×915 (Pixel 7) and 1440×900 with Playwright against a local stand-in for Supabase (report,
  daily limit, blocked, admin tabs and actions, non-admin, suggest a spot), no console errors.
  To make someone an admin: `update public.profiles set role = 'admin' where id = '<user id>';` (they must sign in once first).
- [x] Phase 8: landing + legal. Branch `claude/project-thread-94cmly` (PR 6, merged 2026-12-08). No database changes (uses `impact_stats()` from phase 1).
  Pages live in the `src/app/(marketing)` route group with a shared header (How it works, Food safety, About, account,
  "Find food") and dark footer (`src/components/marketing`).
  `/`: hero with a sticker post-card collage, a scrolling strip of where food comes from, How it works (finding and
  sharing, 3 steps each), Who it's for (6 cards), live numbers (on the map now, portions picked up, times shared,
  community spots; cached 1 minute, a friendly note if they can't load, "just getting started" line while there are no
  real posts), FAQ (8 questions, no JavaScript), closing call to action.
  `/safety`, `/terms`, `/privacy`, `/about`: shared `TextPage` layout with an "On this page" list. Privacy describes what
  the app actually stores and the services it calls (Supabase, Vercel, OpenFreeMap, Photon, Google Maps directions).
  Terms are under Nigerian law. Both are plain-language starting points, worth a lawyer's read before a wide launch.
  Contact: `webvergy@gmail.com` (default in `src/lib/contact.ts`, `NEXT_PUBLIC_CONTACT_EMAIL` overrides). The paused
  account card links to it with a subject line, and the blocked error messages name it. `/about#contact` has it too.
  Checked at 390×844 and 1440×900 with Playwright (no console errors, no sideways scrolling).

- [x] Phase 9: polish + launch. Branch `claude/project-thread-tpzpmr` (PR 7, merged 2026-12-09). No database changes.
  Accessibility: axe (WCAG 2.1 AA) found 9 kinds of problem across 13 pages; now 0 on phone and desktop. Muted text
  `#8FA3A1` → `#566B69` (4.5:1 on white and every pastel), focus ring deep green (leaf green on dark bands, class
  `on-dark`), "Skip to content" link, `<main>` / `<header>` landmarks on `/map`, card titles `h2` under the page `h1`,
  "Post on X" label matches its text. Keyboard-only reserve is a Playwright test.
  Speed: the phone list sheet is placed with CSS before the JS loads (it used to start off-screen, so the list only
  appeared after hydration), detail-page maps load MapLibre only when scrolled into view, the post page gets the
  session from the server so "I'm coming" is right in the first paint, and `vercel.json` runs functions in `dub1`
  next to Supabase eu-west-1. Local Lighthouse mobile (simulated slow 4G, 4x CPU, noisy machine): home 96–98, spot 88,
  map 83–87, post 78–86, sign-in 88–96; accessibility 100 everywhere. Map and post are short of the 90 target here;
  hydration (React DOM, ~800 ms of 4x-throttled CPU) is most of what is left. Real numbers need PageSpeed Insights on production.
  Tests: `npm run test:e2e` (Playwright, Pixel 7 + desktop) builds the app against `tests/e2e/mock/supabase.mjs`, an
  in-memory Supabase stand-in (auth via `/auth/callback?token_hash=<email>`, PostgREST reads, the RPCs, Storage,
  Realtime): find → sign in → reserve → exact address → cancel; keyboard-only reserve; share in 3 steps → All gone;
  axe on 12 pages. 31 pass, 1 skipped (keyboard test runs on desktop only). CI workflow runs tsc, lint and the suite on pull requests.
  README rewritten with a Mermaid architecture diagram; 50 s phone demo video in `docs/demo.mp4` (recorded against the
  stand-in, so the map shows a plain cream base instead of streets).
  Not done: Vercel Analytics (in the stack table, never added).

Notes for whoever continues:
- Supabase project `fridgemap` (ref `hsteghffpjwjqjlfqmcq`, Teslim org). Keys go in `.env.local` (see `.env.example`); they're not in the repo.
- Next.js 16: `middleware.ts` is now `src/proxy.ts`; read `node_modules/next/dist/docs/` before using unfamiliar APIs (see AGENTS.md).
- Cloud sessions: use the "fridgemap" cloud environment (allows Supabase, OpenFreeMap, Photon, Google Fonts and holds the public Supabase keys). The Default one blocks those hosts.
- MapLibre's worker URL is set in `src/lib/map/worker.ts`; keep it if you upgrade maplibre-gl.
- Offline testing: `NEXT_PUBLIC_MAP_STYLE_URL` can point at the stand-in's `/__map-style.json`.
- Don't read `Date.now()` during render in components that are prerendered; use `useNow()` (returns null on the server).

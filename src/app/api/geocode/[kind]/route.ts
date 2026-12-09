import { NextResponse, type NextRequest } from "next/server";

// Address search and reverse lookup go through here instead of straight from the
// browser to Photon. Photon's public server asks apps to identify themselves and
// may block anonymous traffic; browsers can't set a User-Agent, and some ad and
// privacy blockers drop requests to komoot.io. A server hop fixes both and lets
// Vercel cache repeat queries.

const PHOTON_URL = (process.env.PHOTON_URL ?? "https://photon.komoot.io").replace(/\/$/, "");
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://fridgemap-green.vercel.app";
const USER_AGENT = `FridgeMap/1.0 (+${SITE_URL})`;

function coord(value: string | null, max: number): string | null {
  if (value === null || value.trim() === "") return null;
  const n = Number(value);
  return Number.isFinite(n) && Math.abs(n) <= max ? n.toFixed(5) : null;
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  const sp = request.nextUrl.searchParams;
  const lat = coord(sp.get("lat"), 90);
  const lon = coord(sp.get("lon"), 180);

  let upstream: URL;
  if (kind === "search") {
    const q = (sp.get("q") ?? "").trim().slice(0, 120);
    if (q.length < 2) return NextResponse.json({ features: [] });
    upstream = new URL(`${PHOTON_URL}/api/`);
    upstream.searchParams.set("q", q);
    upstream.searchParams.set("limit", "6");
    if (lat && lon) {
      upstream.searchParams.set("lat", lat);
      upstream.searchParams.set("lon", lon);
    }
  } else if (kind === "reverse") {
    if (!lat || !lon) return NextResponse.json({ error: "lat and lon are required" }, { status: 400 });
    upstream = new URL(`${PHOTON_URL}/reverse`);
    upstream.searchParams.set("lat", lat);
    upstream.searchParams.set("lon", lon);
    upstream.searchParams.set("limit", "1");
  } else {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  upstream.searchParams.set("lang", "en");

  try {
    const res = await fetch(upstream, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (!res.ok) {
      console.error(`geocode ${kind}: Photon answered ${res.status}`);
      return NextResponse.json({ error: "Search is unavailable right now" }, { status: 502 });
    }
    const json = (await res.json()) as { features?: unknown[] };
    return NextResponse.json(
      { features: Array.isArray(json.features) ? json.features : [] },
      // Places don't move: let Vercel's CDN answer repeats for a day.
      { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } },
    );
  } catch (e) {
    console.error(`geocode ${kind}: ${(e as Error).message}`);
    return NextResponse.json({ error: "Search is unavailable right now" }, { status: 502 });
  }
}

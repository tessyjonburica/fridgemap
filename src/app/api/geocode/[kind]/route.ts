import { NextResponse, type NextRequest } from "next/server";

// Address search and reverse lookup go through here instead of straight from the
// browser to Photon (photon.komoot.io). Photon's free public server has no uptime
// promise and asks apps to identify themselves; browsers can't set a User-Agent,
// and some ad and privacy blockers drop komoot.io requests. A server hop fixes
// those, lets Vercel cache repeat queries, and gives us a fallback.
//
// Fallback: when Photon is down, OpenStreetMap's Nominatim answers instead.
// Nominatim's usage policy forbids search-as-you-type, so for search it's only
// used when the visitor presses Enter (?submit=1); reverse lookups (one per pin
// move, debounced) are fine.

const PHOTON_URL = (process.env.PHOTON_URL ?? "https://photon.komoot.io").replace(/\/$/, "");
const NOMINATIM_URL = (process.env.NOMINATIM_URL ?? "https://nominatim.openstreetmap.org").replace(/\/$/, "");
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://fridgemap-green.vercel.app";
const HEADERS = { "User-Agent": `FridgeMap/1.0 (+${SITE_URL})`, Accept: "application/json", Referer: SITE_URL };

type Feature = {
  geometry: { coordinates: [number, number] };
  properties: Record<string, string | number | undefined>;
};

function coord(value: string | null, max: number): string | null {
  if (value === null || value.trim() === "") return null;
  const n = Number(value);
  return Number.isFinite(n) && Math.abs(n) <= max ? n.toFixed(5) : null;
}

async function getJson(url: URL, timeoutMs: number): Promise<unknown> {
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(timeoutMs), cache: "no-store" });
  if (!res.ok) throw new Error(`${url.host} answered ${res.status}`);
  return res.json();
}

async function photon(path: string, params: Record<string, string>): Promise<Feature[]> {
  const url = new URL(`${PHOTON_URL}${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  url.searchParams.set("lang", "en");
  const json = (await getJson(url, 5000)) as { features?: Feature[] };
  return Array.isArray(json.features) ? json.features : [];
}

type NominatimPlace = {
  osm_id?: number;
  osm_type?: string;
  lat: string;
  lon: string;
  name?: string;
  display_name?: string;
  address?: Record<string, string>;
};

/** Nominatim result in Photon's shape, so the browser code reads both the same way. */
function fromNominatim(p: NominatimPlace): Feature {
  const a = p.address ?? {};
  return {
    geometry: { coordinates: [Number(p.lon), Number(p.lat)] },
    properties: {
      osm_id: p.osm_id,
      osm_type: p.osm_type?.charAt(0).toUpperCase(),
      name: p.name || undefined,
      street: a.road ?? a.pedestrian,
      housenumber: a.house_number,
      district: a.suburb ?? a.neighbourhood ?? a.quarter ?? a.city_district,
      locality: a.village ?? a.hamlet,
      city: a.city ?? a.town ?? a.municipality,
      state: a.state,
      country: a.country,
    },
  };
}

async function nominatim(path: string, params: Record<string, string>): Promise<Feature[]> {
  const url = new URL(`${NOMINATIM_URL}${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("accept-language", "en");
  const json = await getJson(url, 6000);
  const list = Array.isArray(json) ? json : json && typeof json === "object" && "lat" in json ? [json] : [];
  return (list as NominatimPlace[]).map(fromNominatim);
}

const unavailable = (body: Record<string, unknown> = {}) =>
  NextResponse.json({ error: "Search is unavailable right now", ...body }, { status: 503 });

const ok = (features: Feature[]) =>
  NextResponse.json(
    { features },
    // Places don't move: let Vercel's CDN answer repeats for a day.
    { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } },
  );

export async function GET(request: NextRequest, { params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  const sp = request.nextUrl.searchParams;
  const lat = coord(sp.get("lat"), 90);
  const lon = coord(sp.get("lon"), 180);

  if (kind === "search") {
    const q = (sp.get("q") ?? "").trim().slice(0, 120);
    if (q.length < 2) return NextResponse.json({ features: [] });
    const near: Record<string, string> = lat && lon ? { lat, lon } : {};
    try {
      return ok(await photon("/api/", { q, limit: "6", ...near }));
    } catch (e) {
      console.error(`geocode search: Photon failed: ${(e as Error).message}`);
    }
    // Typing: tell the browser to offer Enter instead of hammering Nominatim.
    if (sp.get("submit") !== "1") return unavailable({ retryOnSubmit: true });
    try {
      const bias: Record<string, string> =
        lat && lon
          ? { viewbox: [Number(lon) - 0.5, Number(lat) + 0.5, Number(lon) + 0.5, Number(lat) - 0.5].join(",") }
          : {};
      return ok(await nominatim("/search", { q, limit: "6", ...bias }));
    } catch (e) {
      console.error(`geocode search: Nominatim failed: ${(e as Error).message}`);
      return unavailable();
    }
  }

  if (kind === "reverse") {
    if (!lat || !lon) return NextResponse.json({ error: "lat and lon are required" }, { status: 400 });
    try {
      return ok(await photon("/reverse", { lat, lon, limit: "1" }));
    } catch (e) {
      console.error(`geocode reverse: Photon failed: ${(e as Error).message}`);
    }
    try {
      return ok(await nominatim("/reverse", { lat, lon, zoom: "18" }));
    } catch (e) {
      console.error(`geocode reverse: Nominatim failed: ${(e as Error).message}`);
      return unavailable();
    }
  }

  return NextResponse.json({ error: "Not found" }, { status: 404 });
}

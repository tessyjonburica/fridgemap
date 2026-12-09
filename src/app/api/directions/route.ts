import { NextResponse, type NextRequest } from "next/server";
import { WALK_SPEED_MPS, type TravelMode } from "@/lib/directions";

// Route from the finder to a pickup spot, drawn on our own map.
//
// Free, keyless OpenStreetMap routers, tried in order:
//  1. FOSSGIS OSRM (routing.openstreetmap.de): car and foot profiles, worldwide.
//  2. FOSSGIS Valhalla (valhalla1.openstreetmap.de): a different engine on other servers.
//  3. OSRM's demo server (router.project-osrm.org): car only, so walking times
//     come from the distance at walking pace.
// None of them promise uptime, so if all fail we answer 503 and the browser
// draws a straight line with a rough time (see straightLineRoute).
// Their policies ask for an identifying User-Agent, light use and attribution;
// the browser only asks when the directions view opens and re-routes at most
// every 30 s, and the map credits OpenStreetMap.

const OSRM_URL = (process.env.OSRM_URL ?? "https://routing.openstreetmap.de").replace(/\/$/, "");
const VALHALLA_URL = (process.env.VALHALLA_URL ?? "https://valhalla1.openstreetmap.de").replace(/\/$/, "");
const OSRM_DEMO_URL = (process.env.OSRM_DEMO_URL ?? "https://router.project-osrm.org").replace(/\/$/, "");
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://fridgemap-green.vercel.app";
const HEADERS = { "User-Agent": `FridgeMap/1.0 (+${SITE_URL})`, Accept: "application/json", Referer: SITE_URL };

type Point = { lat: number; lng: number };
type Result = { coordinates: [number, number][]; distance: number; duration: number; source: string };

function point(value: string | null): Point | null {
  const parts = (value ?? "").split(",").map(Number);
  if (parts.length !== 2 || !parts.every(Number.isFinite)) return null;
  const [lat, lng] = parts;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat: Number(lat.toFixed(5)), lng: Number(lng.toFixed(5)) };
}

async function getJson(url: string, timeoutMs: number): Promise<unknown> {
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(timeoutMs), cache: "no-store" });
  if (!res.ok) throw new Error(`${new URL(url).host} answered ${res.status}`);
  return res.json();
}

type OsrmResponse = {
  code?: string;
  routes?: { distance: number; duration: number; geometry: { coordinates: [number, number][] } }[];
};

function readOsrm(json: unknown): { coordinates: [number, number][]; distance: number; duration: number } {
  const r = (json as OsrmResponse).routes?.[0];
  if ((json as OsrmResponse).code !== "Ok" || !r || !Array.isArray(r.geometry?.coordinates)) {
    throw new Error(`no route (${(json as OsrmResponse).code ?? "bad response"})`);
  }
  return { coordinates: r.geometry.coordinates, distance: r.distance, duration: r.duration };
}

const osrmPath = (from: Point, to: Point) =>
  `${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson&alternatives=false&steps=false`;

async function fossgisOsrm(from: Point, to: Point, mode: TravelMode): Promise<Result> {
  const profile = mode === "walk" ? "routed-foot/route/v1/driving" : "routed-car/route/v1/driving";
  return { ...readOsrm(await getJson(`${OSRM_URL}/${profile}/${osrmPath(from, to)}`, 5000)), source: "osrm" };
}

/** Valhalla's encoded polyline, 6 decimal places, to [lng, lat] pairs. */
function decodePolyline6(encoded: string): [number, number][] {
  const out: [number, number][] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;
  while (index < encoded.length) {
    for (const which of [0, 1]) {
      let result = 0;
      let shift = 0;
      let byte: number;
      do {
        byte = encoded.charCodeAt(index++) - 63;
        result |= (byte & 0x1f) << shift;
        shift += 5;
      } while (byte >= 0x20 && index < encoded.length);
      const delta = result & 1 ? ~(result >> 1) : result >> 1;
      if (which === 0) lat += delta;
      else lng += delta;
    }
    out.push([lng / 1e6, lat / 1e6]);
  }
  return out;
}

type ValhallaResponse = { trip?: { summary?: { time: number; length: number }; legs?: { shape: string }[] } };

async function valhalla(from: Point, to: Point, mode: TravelMode): Promise<Result> {
  const body = {
    locations: [
      { lat: from.lat, lon: from.lng },
      { lat: to.lat, lon: to.lng },
    ],
    costing: mode === "walk" ? "pedestrian" : "auto",
    units: "kilometers",
    directions_type: "none",
  };
  const json = (await getJson(`${VALHALLA_URL}/route?json=${encodeURIComponent(JSON.stringify(body))}`, 6000)) as ValhallaResponse;
  const trip = json.trip;
  if (!trip?.summary || !trip.legs?.length) throw new Error("no route");
  return {
    coordinates: trip.legs.flatMap((leg) => decodePolyline6(leg.shape)),
    distance: trip.summary.length * 1000,
    duration: trip.summary.time,
    source: "valhalla",
  };
}

async function osrmDemo(from: Point, to: Point, mode: TravelMode): Promise<Result> {
  const r = readOsrm(await getJson(`${OSRM_DEMO_URL}/route/v1/driving/${osrmPath(from, to)}`, 5000));
  // Car roads only; good enough for a walking line, with a walking-pace time.
  return { ...r, duration: mode === "walk" ? r.distance / WALK_SPEED_MPS : r.duration, source: "osrm-demo" };
}

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const from = point(sp.get("from"));
  const to = point(sp.get("to"));
  const mode: TravelMode = sp.get("mode") === "drive" ? "drive" : "walk";
  if (!from || !to) return NextResponse.json({ error: "from and to are required as lat,lng" }, { status: 400 });

  const providers = [
    ["FOSSGIS OSRM", fossgisOsrm],
    ["FOSSGIS Valhalla", valhalla],
    ["OSRM demo", osrmDemo],
  ] as const;
  for (const [name, provider] of providers) {
    try {
      const route = await provider(from, to, mode);
      if (route.coordinates.length >= 2) {
        return NextResponse.json(route, {
          // Same start, end and mode: the roads haven't moved. Short, so a moving finder gets fresh routes.
          headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=3600" },
        });
      }
    } catch (e) {
      console.error(`directions: ${name} failed: ${(e as Error).message}`);
    }
  }
  return NextResponse.json({ error: "Routing is unavailable right now" }, { status: 503 });
}

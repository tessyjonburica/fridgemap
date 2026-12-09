import { distanceMeters, type LatLng } from "@/lib/geo";

export type TravelMode = "walk" | "drive";

export const TRAVEL_MODES: { id: TravelMode; label: string }[] = [
  { id: "walk", label: "Walk" },
  { id: "drive", label: "Drive" },
];

export type Route = {
  /** [lng, lat] pairs from start to end, ready for a GeoJSON LineString. */
  coordinates: [number, number][];
  /** Metres along the roads. */
  distance: number;
  /** Seconds. Driving times assume clear roads. */
  duration: number;
  /**
   * "road": a real route along the streets.
   * "straight": every routing service was down, so this is a straight line with a rough time.
   */
  kind: "road" | "straight";
};

// Rough speeds for the straight-line guess (and for walking when only a car router answered).
export const WALK_SPEED_MPS = 1.25; // about 4.5 km/h
const DRIVE_SPEED_MPS = 5.5; // about 20 km/h, a fair Lagos average
// Streets wind: real routes run roughly a third longer than the straight line.
const DETOUR = 1.35;

/** A straight line with an honest rough time, for when no router answers. */
export function straightLineRoute(from: LatLng, to: LatLng, mode: TravelMode): Route {
  const distance = distanceMeters(from, to) * DETOUR;
  return {
    coordinates: [
      [from.lng, from.lat],
      [to.lng, to.lat],
    ],
    distance,
    duration: distance / (mode === "walk" ? WALK_SPEED_MPS : DRIVE_SPEED_MPS),
    kind: "straight",
  };
}

/** Ask our /api/directions route; falls back to a straight line if it can't help. */
export async function fetchRoute(from: LatLng, to: LatLng, mode: TravelMode, signal?: AbortSignal): Promise<Route> {
  const p = (c: LatLng) => `${c.lat.toFixed(5)},${c.lng.toFixed(5)}`;
  try {
    const res = await fetch(`/api/directions?from=${p(from)}&to=${p(to)}&mode=${mode}`, { signal });
    if (res.ok) {
      const json = (await res.json()) as Partial<Route>;
      if (Array.isArray(json.coordinates) && json.coordinates.length >= 2 && typeof json.duration === "number") {
        return { coordinates: json.coordinates, distance: json.distance ?? 0, duration: json.duration, kind: "road" };
      }
    }
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
  }
  return straightLineRoute(from, to, mode);
}

/** "4 min", "1 hr 5 min". Never "0 min". */
export function formatDuration(seconds: number): string {
  const mins = Math.max(1, Math.round(seconds / 60));
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h} hr ${m} min` : `${h} hr`;
}

/** "350 m", "2.4 km". */
export function formatDistance(metres: number): string {
  if (metres < 950) return `${Math.max(10, Math.round(metres / 10) * 10)} m`;
  const km = metres / 1000;
  return `${km < 10 ? km.toFixed(1) : Math.round(km)} km`;
}

/** Shortest distance in metres from a point to the route line (flat-earth approximation, fine at city scale). */
export function distanceToRoute(point: LatLng, coords: [number, number][]): number {
  const kx = 111_320 * Math.cos((point.lat * Math.PI) / 180);
  const ky = 110_540;
  let best = Infinity;
  for (let i = 0; i < coords.length - 1; i++) {
    const ax = (coords[i][0] - point.lng) * kx;
    const ay = (coords[i][1] - point.lat) * ky;
    const bx = (coords[i + 1][0] - point.lng) * kx;
    const by = (coords[i + 1][1] - point.lat) * ky;
    const dx = bx - ax;
    const dy = by - ay;
    const len = dx * dx + dy * dy;
    const t = len === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len));
    best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
  }
  return best;
}

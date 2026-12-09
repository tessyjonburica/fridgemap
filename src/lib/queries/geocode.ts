import type { LatLng } from "@/lib/geo";

export type Place = { id: string; name: string; detail: string; center: LatLng };

type PhotonFeature = {
  geometry: { coordinates: [number, number] };
  properties: {
    osm_id?: number;
    osm_type?: string;
    name?: string;
    street?: string;
    housenumber?: string;
    district?: string;
    locality?: string;
    city?: string;
    state?: string;
    country?: string;
  };
};

/**
 * Address / area search via Photon (OpenStreetMap, free, no key), through our own
 * /api/geocode route (see src/app/api/geocode). Results are biased towards `near`
 * so local places come first.
 */
/** Thrown when as-you-type search is down but pressing Enter can still search. */
export class SearchNeedsSubmit extends Error {
  constructor() {
    super("Press Enter to search");
    this.name = "SearchNeedsSubmit";
  }
}

export async function searchPlaces(query: string, near: LatLng, signal?: AbortSignal, submit = false): Promise<Place[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const url = new URL("/api/geocode/search", window.location.origin);
  url.searchParams.set("q", q);
  url.searchParams.set("lat", String(near.lat));
  url.searchParams.set("lon", String(near.lng));
  if (submit) url.searchParams.set("submit", "1");

  const res = await fetch(url, { signal });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { retryOnSubmit?: boolean } | null;
    if (body?.retryOnSubmit) throw new SearchNeedsSubmit();
    throw new Error("Search is unavailable right now");
  }
  const json = (await res.json()) as { features?: PhotonFeature[] };

  const seen = new Set<string>();
  return (json.features ?? [])
    .map((f, i): Place => {
      const p = f.properties;
      const name = p.name ?? [p.housenumber, p.street].filter(Boolean).join(" ") ?? "Unnamed place";
      const detail = [p.district ?? p.locality, p.city, p.state, p.country].filter(Boolean).join(", ");
      return {
        id: `${p.osm_type ?? "x"}${p.osm_id ?? i}`,
        name: name || detail,
        detail,
        center: { lng: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] },
      };
    })
    .filter((p) => {
      const key = `${p.name}|${p.detail}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

export type ReverseResult = { area: string | null; address: string | null };

/** Nearest area name (and a street address when there is one) for a point, via Photon (through /api/geocode). */
export async function reverseGeocode(point: LatLng, signal?: AbortSignal): Promise<ReverseResult> {
  const url = new URL("/api/geocode/reverse", window.location.origin);
  url.searchParams.set("lat", String(point.lat));
  url.searchParams.set("lon", String(point.lng));
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error("Lookup is unavailable right now");
  const json = (await res.json()) as { features?: PhotonFeature[] };
  const p = json.features?.[0]?.properties;
  if (!p) return { area: null, address: null };
  const area = p.district ?? p.locality ?? p.city ?? null;
  const street = [p.housenumber, p.street].filter(Boolean).join(" ");
  return { area: area ? area.slice(0, 80) : null, address: street ? street.slice(0, 200) : null };
}

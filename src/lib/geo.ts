export type LatLng = { lat: number; lng: number };

/** Default view: central Lagos. */
export const DEFAULT_CENTER: LatLng = { lat: 6.5244, lng: 3.3792 };
export const DEFAULT_ZOOM = 11.5;

const EARTH_RADIUS_M = 6_371_000;

/** Great-circle distance in metres. */
export function distanceMeters(a: LatLng, b: LatLng): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

/** Search radius that covers the visible map: centre → corner, clamped to 2–50 km. */
export function radiusForBounds(center: LatLng, corner: LatLng): number {
  return Math.round(Math.min(50_000, Math.max(2_000, distanceMeters(center, corner))));
}

/** Round a coordinate so tiny map nudges don't trigger new requests. */
export function roundCoord(n: number, step = 0.005): number {
  // toFixed drops float noise (6.515000000000001) so cache keys and requests stay clean.
  return Number((Math.round(n / step) * step).toFixed(6));
}

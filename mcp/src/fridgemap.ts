/**
 * A small, read-only client for FridgeMap's public API.
 *
 * It only calls what FridgeMap already exposes to anonymous visitors of the map:
 * the `nearby_posts`, `nearby_spots`, `impact_stats` and `allowed_food_tags`
 * SQL functions, and public reads of `posts` and `spots`. Row-level security in
 * FridgeMap's database still applies to every call, so hidden posts and exact
 * pickup addresses are never returned.
 */

export type Fetch = typeof fetch;

export interface FridgeMapConfig {
  supabaseUrl: string;
  publishableKey: string;
  siteUrl: string;
  fetch?: Fetch;
}

export interface NearbyPost {
  id: string;
  kind: "drop" | "spot_update";
  spot_id: string | null;
  title: string;
  tags: string[];
  note: string | null;
  portions_total: number;
  portions_left: number;
  area_label: string | null;
  location_mode: "exact" | "approximate";
  starts_at: string;
  ends_at: string;
  created_at: string;
  is_demo: boolean;
  distance_m: number;
}

export interface NearbySpot {
  id: string;
  name: string;
  description: string | null;
  kind: string;
  address: string | null;
  area_label: string | null;
  hours_text: string | null;
  is_demo: boolean;
  last_stocked_at: string | null;
  distance_m: number;
}

export interface PostDetail {
  id: string;
  kind: "drop" | "spot_update";
  title: string;
  tags: string[];
  note: string | null;
  portions_total: number;
  portions_left: number;
  area_label: string | null;
  location_mode: "exact" | "approximate";
  starts_at: string;
  ends_at: string;
  status: string;
  is_demo: boolean;
  spot: { id: string; name: string; kind: string; area_label: string | null } | null;
}

export interface ImpactStats {
  posts_total: number;
  portions_shared: number;
  spots_total: number;
  active_now: number;
}

export interface Place {
  name: string;
  lat: number;
  lng: number;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Lagos city centre. Place searches are biased towards it, as in the FridgeMap app. */
export const LAGOS = { lat: 6.5244, lng: 3.3792 };

export class FridgeMapError extends Error {}

export class FridgeMapClient {
  private readonly fetch: Fetch;

  constructor(private readonly config: FridgeMapConfig) {
    this.fetch = config.fetch ?? globalThis.fetch;
  }

  get siteUrl(): string {
    return this.config.siteUrl.replace(/\/$/, "");
  }

  postUrl(id: string): string {
    return `${this.siteUrl}/p/${id}`;
  }

  spotUrl(id: string): string {
    return `${this.siteUrl}/s/${id}`;
  }

  private headers(): Record<string, string> {
    return {
      apikey: this.config.publishableKey,
      "Content-Type": "application/json",
      Accept: "application/json",
    };
  }

  private async rpc<T>(fn: string, body: Record<string, unknown>): Promise<T> {
    const res = await this.fetch(`${this.config.supabaseUrl}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new FridgeMapError(`FridgeMap ${fn} failed (HTTP ${res.status})`);
    return (await res.json()) as T;
  }

  private async select<T>(table: string, query: string): Promise<T> {
    const res = await this.fetch(`${this.config.supabaseUrl}/rest/v1/${table}?${query}`, {
      headers: this.headers(),
    });
    if (!res.ok) throw new FridgeMapError(`FridgeMap read of ${table} failed (HTTP ${res.status})`);
    return (await res.json()) as T;
  }

  nearbyPosts(p: { lat: number; lng: number; radiusM: number; tags?: string[]; limit: number }) {
    return this.rpc<NearbyPost[]>("nearby_posts", {
      p_lat: p.lat,
      p_lng: p.lng,
      p_radius_m: Math.round(p.radiusM),
      p_tags: p.tags && p.tags.length > 0 ? p.tags : null,
      p_limit: p.limit,
    });
  }

  nearbySpots(p: { lat: number; lng: number; radiusM: number; limit: number }) {
    return this.rpc<NearbySpot[]>("nearby_spots", {
      p_lat: p.lat,
      p_lng: p.lng,
      p_radius_m: Math.round(p.radiusM),
      p_limit: p.limit,
    });
  }

  async impactStats(): Promise<ImpactStats> {
    const rows = await this.rpc<ImpactStats[]>("impact_stats", {});
    return rows[0] ?? { posts_total: 0, portions_shared: 0, spots_total: 0, active_now: 0 };
  }

  foodTags(): Promise<string[]> {
    return this.rpc<string[]>("allowed_food_tags", {});
  }

  async getPost(id: string): Promise<PostDetail | null> {
    if (!UUID.test(id)) return null;
    const fields =
      "id,kind,title,tags,note,portions_total,portions_left,area_label,location_mode,starts_at,ends_at,status,is_demo,spot:spots(id,name,kind,area_label)";
    const rows = await this.select<PostDetail[]>(
      "posts",
      `select=${encodeURIComponent(fields)}&id=eq.${id}&limit=1`,
    );
    return rows[0] ?? null;
  }

  /** Turns a place name ("Yaba", "UNILAG") into coordinates with Photon (OpenStreetMap), biased to Lagos. */
  async geocode(query: string): Promise<Place | null> {
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&lat=${LAGOS.lat}&lon=${LAGOS.lng}&limit=1`;
    const res = await this.fetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) throw new FridgeMapError(`Place search failed (HTTP ${res.status})`);
    const data = (await res.json()) as {
      features?: { geometry: { coordinates: [number, number] }; properties: Record<string, string | undefined> }[];
    };
    const f = data.features?.[0];
    if (!f) return null;
    const p = f.properties;
    const name = [p.name, p.county ?? p.district ?? p.city, p.state].filter(Boolean).join(", ");
    return { name: name || query, lng: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] };
  }
}

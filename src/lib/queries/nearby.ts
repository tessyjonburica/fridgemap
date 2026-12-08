import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/client";

export type NearbyPost = Database["public"]["Functions"]["nearby_posts"]["Returns"][number];
export type NearbySpot = Database["public"]["Functions"]["nearby_spots"]["Returns"][number];

export type NearbyParams = { lat: number; lng: number; radius: number; tags: string[] | null };

export async function fetchNearbyPosts({ lat, lng, radius, tags }: NearbyParams): Promise<NearbyPost[]> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc("nearby_posts", {
    p_lat: lat,
    p_lng: lng,
    p_radius_m: radius,
    p_tags: tags ?? undefined,
    p_limit: 150,
  });
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function fetchNearbySpots({ lat, lng, radius }: Omit<NearbyParams, "tags">): Promise<NearbySpot[]> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc("nearby_spots", {
    p_lat: lat,
    p_lng: lng,
    p_radius_m: radius,
    p_limit: 100,
  });
  if (error) throw new Error(error.message);
  return data ?? [];
}

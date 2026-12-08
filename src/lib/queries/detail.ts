import { createPublicClient } from "@/lib/supabase/public";
import type { Database } from "@/lib/supabase/database.types";

type Tables = Database["public"]["Tables"];
type PostRow = Tables["posts"]["Row"];
type SpotRow = Tables["spots"]["Row"];

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(id: string): boolean {
  return UUID.test(id);
}

export const POST_FIELDS =
  "id, author_id, kind, spot_id, title, tags, note, photo_path, portions_total, portions_left, lat, lng, area_label, location_mode, starts_at, ends_at, status, is_demo, created_at" as const;

export type PostDetail = Pick<
  PostRow,
  | "id"
  | "author_id"
  | "kind"
  | "spot_id"
  | "title"
  | "tags"
  | "note"
  | "photo_path"
  | "portions_total"
  | "portions_left"
  | "area_label"
  | "location_mode"
  | "starts_at"
  | "ends_at"
  | "status"
  | "is_demo"
  | "created_at"
> & { lat: number; lng: number; spot: Pick<SpotRow, "id" | "name" | "kind" | "area_label"> | null };

export type SpotDetail = Pick<
  SpotRow,
  "id" | "name" | "description" | "kind" | "address" | "area_label" | "hours_text" | "is_demo"
> & {
  // Generated columns, never null in practice (location is required).
  lat: number;
  lng: number;
};

/** A post anyone may see (hidden posts are filtered out by row-level security). */
export async function getPost(id: string): Promise<PostDetail | null> {
  if (!isUuid(id)) return null;
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("posts")
    .select(`${POST_FIELDS}, spot:spots(id, name, kind, area_label)`)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as PostDetail | null) ?? null;
}

/** An approved spot plus its recent "just stocked" updates, newest first. */
export async function getSpot(id: string): Promise<{ spot: SpotDetail; updates: PostDetail[] } | null> {
  if (!isUuid(id)) return null;
  const supabase = createPublicClient();
  const [spotRes, postsRes] = await Promise.all([
    supabase
      .from("spots")
      .select("id, name, description, kind, lat, lng, address, area_label, hours_text, is_demo")
      .eq("id", id)
      .eq("status", "approved")
      .maybeSingle(),
    supabase
      .from("posts")
      .select(POST_FIELDS)
      .eq("spot_id", id)
      .in("status", ["active", "all_gone", "expired"])
      .order("created_at", { ascending: false })
      .limit(10),
  ]);
  if (spotRes.error) throw new Error(spotRes.error.message);
  if (postsRes.error) throw new Error(postsRes.error.message);
  if (!spotRes.data) return null;
  return {
    spot: spotRes.data as SpotDetail,
    updates: (postsRes.data ?? []).map((p) => ({ ...p, spot: null }) as PostDetail),
  };
}

"use server";

import { createClient } from "@/lib/supabase/server";
import { postErrorMessage, postSchema } from "@/lib/validation/post";

export type CreatePostResult = { ok: true; id: string } | { ok: false; error: string; code?: string };

/** Validates with the shared schema, then posts through create_post() as the signed-in user. */
export async function createPost(input: unknown): Promise<CreatePostResult> {
  const parsed = postSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Some details need another look." };
  }
  const v = parsed.data;

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims?.sub) return { ok: false, error: postErrorMessage("not_authenticated"), code: "not_authenticated" };

  // The window is measured from the server's clock, not the phone's.
  const endsAt = new Date(Date.now() + v.windowMinutes * 60_000).toISOString();
  const text = (s: string | undefined) => (s && s.trim() ? s.trim() : undefined);

  const { data, error } = await supabase.rpc("create_post", {
    p_title: v.title,
    p_tags: v.tags,
    p_portions: v.portions,
    p_ends_at: endsAt,
    p_lat: v.lat,
    p_lng: v.lng,
    p_location_mode: v.locationMode,
    p_area_label: text(v.areaLabel),
    p_exact_address: text(v.exactAddress),
    p_note: text(v.note),
    p_pickup_instructions: text(v.pickupInstructions),
    p_photo_path: v.photoPath ?? undefined,
  });

  if (error || !data) {
    const code = error?.message?.match(/^[a-z_]+$/) ? error.message : undefined;
    return { ok: false, error: postErrorMessage(code), code };
  }
  return { ok: true, id: (data as { id: string }).id };
}

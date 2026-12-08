"use server";

import { createClient } from "@/lib/supabase/server";
import { spotErrorMessage, spotSchema } from "@/lib/validation/spot";

export type SuggestSpotResult = { ok: true; id: string } | { ok: false; error: string; code?: string };

export async function suggestSpot(input: unknown): Promise<SuggestSpotResult> {
  const parsed = spotSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Some details need another look." };
  }
  const v = parsed.data;
  const text = (s: string | undefined) => (s && s.trim() ? s.trim() : undefined);

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("suggest_spot", {
    p_name: v.name,
    p_kind: v.kind,
    p_lat: v.lat,
    p_lng: v.lng,
    p_address: text(v.address),
    p_area_label: text(v.areaLabel),
    p_hours_text: text(v.hoursText),
    p_description: text(v.description),
  });
  if (error || !data) {
    const code = error?.message?.match(/^[a-z_]+$/) ? error.message : undefined;
    return { ok: false, error: spotErrorMessage(code), code };
  }
  return { ok: true, id: (data as { id: string }).id };
}

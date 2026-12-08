import type { Database } from "@/lib/supabase/database.types";

export type SpotKind = Database["public"]["Enums"]["spot_kind"];

export const SPOT_KIND_LABEL: Record<SpotKind, string> = {
  fridge: "Community fridge",
  food_bank: "Food bank",
  church: "Church pantry",
  restaurant: "Restaurant surplus",
  other: "Food spot",
};

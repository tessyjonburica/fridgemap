import { cacheLife } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";

export type ImpactStats = {
  postsTotal: number;
  portionsShared: number;
  spotsTotal: number;
  activeNow: number;
};

/**
 * Public totals for the landing page, from `impact_stats()` (real posts only,
 * except "active now" which counts everything on the map). Cached for a few
 * minutes so the home page stays fast. Throws on failure; errors aren't cached.
 */
export async function getImpactStats(): Promise<ImpactStats> {
  "use cache";
  cacheLife("minutes");
  const { data, error } = await createPublicClient().rpc("impact_stats");
  if (error) throw new Error(error.message);
  const row = data?.[0];
  return {
    postsTotal: Number(row?.posts_total ?? 0),
    portionsShared: Number(row?.portions_shared ?? 0),
    spotsTotal: Number(row?.spots_total ?? 0),
    activeNow: Number(row?.active_now ?? 0),
  };
}

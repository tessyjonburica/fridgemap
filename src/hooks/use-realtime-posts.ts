"use client";

import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { RealtimePostgresChangesPayload } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";
import type { NearbyPost } from "@/lib/queries/nearby";

export type PostRow = Database["public"]["Tables"]["posts"]["Row"];
type Change = RealtimePostgresChangesPayload<PostRow>;

/** The fields a live update can change. Location never changes after posting. */
export type LivePostFields = Pick<PostRow, "portions_left" | "portions_total" | "status" | "ends_at">;

export function liveFields(row: Partial<PostRow>): Partial<LivePostFields> {
  const out: Partial<LivePostFields> = {};
  if (row.portions_left !== undefined) out.portions_left = row.portions_left;
  if (row.portions_total !== undefined) out.portions_total = row.portions_total;
  if (row.status !== undefined) out.status = row.status;
  if (row.ends_at !== undefined) out.ends_at = row.ends_at;
  return out;
}

let channelSeq = 0;

/**
 * Subscribe to changes on the posts table. Row-level security still applies, so
 * hidden posts are never pushed, and post_private is not in the publication at all.
 */
export function usePostChanges(
  filter: string | null,
  onChange: (change: Change) => void,
  { enabled = true }: { enabled?: boolean } = {},
) {
  const handler = useRef(onChange);
  useEffect(() => {
    handler.current = onChange;
  });

  useEffect(() => {
    if (!enabled) return;
    const supabase = createClient();
    const channel = supabase
      .channel(`posts-${filter ?? "all"}-${++channelSeq}`)
      .on<PostRow>(
        "postgres_changes",
        { event: "*", schema: "public", table: "posts", ...(filter ? { filter } : {}) },
        (payload) => handler.current(payload),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [filter, enabled]);
}

/**
 * Keep the map's nearby lists live: counts and status change in place straight
 * away; a new post triggers a refetch so it lands with its distance and pops in.
 */
export function useRealtimeNearby() {
  const queryClient = useQueryClient();
  const refetchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (refetchTimer.current) clearTimeout(refetchTimer.current);
    },
    [],
  );

  usePostChanges(null, (change) => {
    if (change.eventType === "UPDATE") {
      const row = change.new;
      const patch = liveFields(row);
      queryClient.setQueriesData<NearbyPost[]>({ queryKey: ["nearby-posts"] }, (list) => {
        if (!list) return list;
        if (row.status && row.status !== "active") return list.filter((p) => p.id !== row.id);
        return list.map((p) => (p.id === row.id ? { ...p, ...patch } : p));
      });
      // Spots show "last stocked"; a post moving on may change that.
      if (row.spot_id) queryClient.invalidateQueries({ queryKey: ["nearby-spots"] });
      return;
    }
    if (change.eventType === "DELETE") {
      const id = (change.old as Partial<PostRow>).id;
      queryClient.setQueriesData<NearbyPost[]>({ queryKey: ["nearby-posts"] }, (list) => list?.filter((p) => p.id !== id));
      return;
    }
    // INSERT: batch bursts of new posts into one refetch.
    if (refetchTimer.current) clearTimeout(refetchTimer.current);
    refetchTimer.current = setTimeout(() => {
      queryClient.invalidateQueries({ queryKey: ["nearby-posts"] });
      if (change.new.spot_id) queryClient.invalidateQueries({ queryKey: ["nearby-spots"] });
    }, 800);
  });
}

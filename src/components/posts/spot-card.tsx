"use client";

import { Clock, MapPin } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { formatDistance, timeAgo } from "@/lib/format";
import { useNow } from "@/hooks/use-now";
import type { NearbySpot } from "@/lib/queries/nearby";
import { FridgeSticker } from "@/components/stickers/stickers";
import { Badge } from "@/components/ui/badge";

const KIND_LABEL: Record<NearbySpot["kind"], string> = {
  fridge: "Community fridge",
  food_bank: "Food bank",
  church: "Church pantry",
  restaurant: "Restaurant surplus",
  other: "Food spot",
};

export function SpotCard({
  spot,
  active,
  onSelect,
}: {
  spot: NearbySpot;
  active: boolean;
  onSelect: () => void;
}) {
  const now = useNow();
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "group flex w-full gap-4 rounded-card-sm border-2 bg-white p-4 text-left transition-all duration-300 ease-soft hover:-translate-y-0.5 hover:shadow-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        active ? "border-deep shadow-soft" : "border-hairline",
      )}
    >
      <div className="grid size-16 shrink-0 place-items-center rounded-2xl bg-sky transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105">
        <FridgeSticker className="size-11" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex flex-wrap gap-1.5">
          <Badge>{KIND_LABEL[spot.kind]}</Badge>
          {spot.is_demo ? <Badge tone="demo">Demo</Badge> : null}
        </div>
        <h3 className="line-clamp-2 text-[17px] leading-snug text-ink">{spot.name}</h3>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-70">
          <span className="inline-flex items-center gap-1">
            <MapPin className="size-3.5" aria-hidden />
            {spot.area_label ?? "Nearby"}
            <span className="text-ink-muted">· {formatDistance(spot.distance_m)}</span>
          </span>
          {spot.hours_text ? (
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3.5" aria-hidden />
              {spot.hours_text}
            </span>
          ) : null}
        </div>
        {spot.last_stocked_at && now !== null ? (
          <p className="mt-2 text-xs text-ink-muted">Last stocked {timeAgo(spot.last_stocked_at, now)}</p>
        ) : null}
      </div>
    </button>
  );
}

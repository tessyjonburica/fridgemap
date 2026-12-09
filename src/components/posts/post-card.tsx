"use client";

import Link from "next/link";
import { MapPin } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { PASTEL_BG, pastelForTags } from "@/lib/food";
import { formatDistance, freshness } from "@/lib/format";
import { useNow } from "@/hooks/use-now";
import { FoodSticker } from "@/components/stickers/stickers";
import { Badge } from "@/components/ui/badge";
import { Countdown } from "@/components/ui/countdown";
import { PortionsBar } from "@/components/ui/portions-bar";

export type PostCardData = {
  id: string;
  title: string;
  tags: string[];
  portions_left: number;
  portions_total: number;
  area_label: string | null;
  created_at: string;
  ends_at: string;
  distance_m?: number | null;
  is_demo?: boolean;
  kind?: "drop" | "spot_update";
};

/** Compact card used in the nearby list. */
export function PostCard({
  post,
  href,
  active = false,
  onSelect,
  className,
}: {
  post: PostCardData;
  href?: string;
  active?: boolean;
  onSelect?: () => void;
  className?: string;
}) {
  const now = useNow();
  const pastel = pastelForTags(post.tags);
  const fresh = now === null ? "active" : freshness(post.created_at, post.ends_at, now);

  const body = (
    <>
      <div
        className={cn(
          "relative grid size-16 shrink-0 place-items-center rounded-2xl transition-transform duration-300 ease-soft group-hover:-rotate-3 group-hover:scale-105",
          PASTEL_BG[pastel],
        )}
      >
        <FoodSticker tag={post.tags[0] ?? "other"} className="size-11" />
        {post.tags.length > 1 ? (
          <span className="absolute -bottom-1 -right-1 grid size-6 place-items-center rounded-full border-2 border-white bg-white">
            <FoodSticker tag={post.tags[1]} className="size-4" />
          </span>
        ) : null}
      </div>

      <div className="min-w-0 flex-1">
        <div className="mb-1 flex flex-wrap items-center gap-1.5">
          {fresh === "fresh" ? <Badge tone="fresh" live>Just posted</Badge> : null}
          {fresh === "soon" ? <Badge tone="soon">Ending soon</Badge> : null}
          {post.kind === "spot_update" ? <Badge>Spot</Badge> : null}
          {post.is_demo ? <Badge tone="demo">Example</Badge> : null}
        </div>
        <h2 className="line-clamp-2 text-[17px] leading-snug text-ink">{post.title}</h2>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-70">
          <span className="inline-flex items-center gap-1">
            <MapPin className="size-3.5" aria-hidden />
            {post.area_label ?? "Nearby"}
            {post.distance_m != null ? <span className="text-ink-muted">· {formatDistance(post.distance_m)}</span> : null}
          </span>
          <Countdown endsAt={post.ends_at} />
        </div>
        <PortionsBar left={post.portions_left} total={post.portions_total} compact className="mt-3" />
      </div>
    </>
  );

  const classes = cn(
    "group flex w-full gap-4 rounded-card-sm border-2 bg-white p-4 text-left transition-all duration-300 ease-soft hover:-translate-y-0.5 hover:shadow-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep",
    active ? "border-deep shadow-soft" : "border-hairline",
    className,
  );

  if (href) {
    return (
      <Link href={href} className={classes} onClick={onSelect}>
        {body}
      </Link>
    );
  }
  return (
    <button type="button" className={classes} onClick={onSelect}>
      {body}
    </button>
  );
}

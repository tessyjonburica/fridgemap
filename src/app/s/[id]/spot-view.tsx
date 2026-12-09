"use client";

import { LazyMiniMap } from "@/components/map/lazy-mini-map";
import { Clock, MapPin, Navigation } from "lucide-react";
import { timeAgo, timeLeft } from "@/lib/format";
import { directionsUrl } from "@/lib/share";
import { SPOT_KIND_LABEL } from "@/lib/spots";
import type { PostDetail, SpotDetail } from "@/lib/queries/detail";
import { useNow } from "@/hooks/use-now";
import { FridgeSticker } from "@/components/stickers/stickers";
import { Badge } from "@/components/ui/badge";
import { ButtonLink, buttonStyles } from "@/components/ui/button";
import { FoodTagBadge } from "@/components/ui/chip";
import { PostCard } from "@/components/posts/post-card";
import { ShareButtons } from "@/components/posts/share-buttons";


export function SpotView({ spot, updates, url }: { spot: SpotDetail; updates: PostDetail[]; url: string }) {
  const now = useNow();
  const isLive = (p: PostDetail) =>
    p.status === "active" && p.portions_left > 0 && (now === null || !timeLeft(p.ends_at, now).ended);
  const live = updates.filter(isLive);
  const past = updates.filter((p) => !isLive(p));
  const lastStocked = updates[0]?.created_at ?? null;

  return (
    <article className="space-y-5">
      <div className="relative grid h-44 place-items-center overflow-hidden rounded-card border-2 border-hairline bg-sky">
        <FridgeSticker className="size-24 animate-pop-in" />
        <div className="absolute left-4 top-4 flex flex-wrap gap-1.5">
          <Badge>{SPOT_KIND_LABEL[spot.kind]}</Badge>
          {live.length > 0 ? <Badge tone="fresh" live>Food here now</Badge> : null}
          {spot.is_demo ? <Badge tone="demo">Example</Badge> : null}
        </div>
      </div>

      <div>
        <h1 className="text-3xl leading-tight text-ink sm:text-4xl">{spot.name}</h1>
        {spot.description ? <p className="mt-2 leading-relaxed text-ink-70">{spot.description}</p> : null}
      </div>

      <section className="space-y-2.5 rounded-card-sm border-2 border-hairline bg-white p-5 text-ink" aria-label="Details">
        <p className="flex gap-2">
          <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>
            {spot.address ?? spot.area_label ?? "Address not given"}
            {spot.address && spot.area_label ? <span className="text-ink-muted"> · {spot.area_label}</span> : null}
          </span>
        </p>
        {spot.hours_text ? (
          <p className="flex gap-2">
            <Clock className="mt-0.5 size-4 shrink-0" aria-hidden />
            {spot.hours_text}
          </p>
        ) : null}
        <p className="text-sm text-ink-muted">
          {lastStocked && now !== null ? `Last stocked ${timeAgo(lastStocked, now)}` : lastStocked ? " " : "No stock updates yet"}
        </p>
      </section>

      {spot.is_demo ? (
        <section className="rounded-card-sm border-2 border-[#1E4E8C]/20 bg-sky p-5" aria-label="Example spot">
          <h2 className="text-lg text-ink">This is an example spot</h2>
          <p className="mt-1 leading-relaxed text-ink-70">
            It shows how FridgeMap works. It isn&apos;t a real place, so there are no directions.
          </p>
        </section>
      ) : (
        <a
          href={directionsUrl(spot.lat, spot.lng)}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonStyles({ size: "lg", className: "w-full" })}
        >
          <Navigation className="size-5" aria-hidden />
          Directions
        </a>
      )}

      <div className="relative h-48 overflow-hidden rounded-card-sm border-2 border-hairline">
        <LazyMiniMap lat={spot.lat} lng={spot.lng}>
          <span className="grid size-10 place-items-center rounded-xl border-[3px] border-ink bg-sky shadow-soft">
            <FridgeSticker className="size-7" />
          </span>
        </LazyMiniMap>
      </div>

      <section aria-labelledby="live-heading" className="space-y-3">
        <h2 id="live-heading" className="text-xl text-ink">
          Food here now
        </h2>
        {live.length > 0 ? (
          live.map((p) => <PostCard key={p.id} post={p} href={`/p/${p.id}`} />)
        ) : (
          <p className="rounded-card-sm bg-section p-4 text-sm leading-relaxed text-ink-70">
            Nothing posted right now. Spots are often restocked, so check back later
            {spot.hours_text ? ` (${spot.hours_text.toLowerCase()})` : ""}.
          </p>
        )}
      </section>

      {past.length > 0 ? (
        <section aria-labelledby="past-heading" className="space-y-2">
          <h2 id="past-heading" className="text-sm text-ink-70">
            Earlier updates
          </h2>
          <ul className="divide-y divide-hairline rounded-card-sm border-2 border-hairline bg-white">
            {past.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <span className="min-w-0">
                  <span className="block truncate text-ink">{p.title}</span>
                  <span className="mt-1 flex flex-wrap gap-1">
                    {p.tags.slice(0, 3).map((t) => (
                      <FoodTagBadge key={t} tag={t} />
                    ))}
                  </span>
                </span>
                <span className="text-xs text-ink-muted">
                  {p.status === "all_gone" || p.portions_left === 0 ? "All gone" : "Ended"}
                  {now !== null ? ` · ${timeAgo(p.created_at, now)}` : ""}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {!spot.is_demo ? (
        <section aria-label="Share">
          <h2 className="mb-2 text-sm text-ink-70">Share this spot</h2>
          <ShareButtons text={`${spot.name} on FridgeMap`} url={url} />
        </section>
      ) : null}

      <ButtonLink href="/map" variant="ghost" arrow className="w-full">
        See all food nearby
      </ButtonLink>
    </article>
  );
}

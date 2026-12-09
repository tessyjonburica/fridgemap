"use client";

import type { SessionUser } from "@/lib/auth";
import { LazyMiniMap } from "@/components/map/lazy-mini-map";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarClock, ChevronRight, Info, MapPin, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { PASTEL_BG, pastelForTags } from "@/lib/food";
import { freshness, timeAgo, timeLeft } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import { postPhotoUrl } from "@/lib/supabase/public";
import type { PostDetail } from "@/lib/queries/detail";
import { useNow } from "@/hooks/use-now";
import { liveFields, usePostChanges, type LivePostFields } from "@/hooks/use-realtime-posts";
import { ReservePanel } from "./reserve-panel";
import { FoodSticker, FridgeSticker, SparkleSticker } from "@/components/stickers/stickers";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { FoodTagBadge } from "@/components/ui/chip";
import { Countdown } from "@/components/ui/countdown";
import { EmptyState } from "@/components/ui/empty-state";
import { PortionsBar } from "@/components/ui/portions-bar";
import { ShareButtons } from "@/components/posts/share-buttons";
import { ReportButton } from "@/components/posts/report-button";


/**
 * Portions and status, live. Realtime pushes changes as they happen; a slow poll
 * catches anything missed (and posts that were hidden, which are never pushed).
 */
function useLivePost(initial: PostDetail) {
  const queryClient = useQueryClient();
  const key = ["post-live", initial.id];
  const query = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await createClient()
        .from("posts")
        .select("portions_left, portions_total, status, ends_at")
        .eq("id", initial.id)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data;
    },
    initialData: {
      portions_left: initial.portions_left,
      portions_total: initial.portions_total,
      status: initial.status,
      ends_at: initial.ends_at,
    },
    refetchInterval: 60_000,
  });

  const patch = (fields: Partial<LivePostFields>) =>
    queryClient.setQueryData<LivePostFields | null>(key, (prev) => (prev ? { ...prev, ...fields } : prev));

  usePostChanges(`id=eq.${initial.id}`, (change) => {
    if (change.eventType === "UPDATE") patch(liveFields(change.new));
    if (change.eventType === "DELETE") queryClient.setQueryData(key, null);
  });

  return { live: query.data, patch };
}

/** True once after posting (?new=1); the flag is removed so a refresh or shared link won't show it. */
function useJustPosted() {
  const params = useSearchParams();
  const [shown] = useState(() => params.get("new") === "1");
  useEffect(() => {
    if (!shown) return;
    const url = new URL(window.location.href);
    url.searchParams.delete("new");
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
  }, [shown]);
  return shown;
}

function clock(iso: string) {
  return new Date(iso).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

export function PostView({
  initial,
  viewer,
  url,
}: {
  initial: PostDetail;
  /** Who's looking, as the server saw it (null = signed out). */
  viewer: SessionUser | null;
  url: string;
}) {
  const now = useNow();
  const justPosted = useJustPosted();
  const { live, patch } = useLivePost(initial);
  const post = { ...initial, ...(live ?? {}) };
  // Hidden or deleted since the page loaded. (The giver can still read their own hidden post.)
  const removed = live === null || post.status === "hidden";

  const ended = post.status === "expired" || (now !== null && timeLeft(post.ends_at, now).ended);
  const allGone = post.status === "all_gone" || (post.status === "active" && post.portions_left === 0 && !ended);
  const open = post.status === "active" && !ended && post.portions_left > 0 && !removed;
  const inWindow = post.status === "active" && !ended && !removed;
  const notStarted = now !== null && Date.parse(post.starts_at) > now;
  const fresh = now === null ? "active" : freshness(post.created_at, post.ends_at, now);
  const approximate = post.location_mode === "approximate";
  const pastel = pastelForTags(post.tags);
  const photo = postPhotoUrl(post.photo_path);
  const shareText = `Free food${post.area_label ? ` in ${post.area_label}` : ""}: ${post.title}`;

  if (removed) {
    return (
      <EmptyState
        mood="sleepy"
        title="This post was taken down"
        description={
          live?.status === "hidden"
            ? "It was hidden after reports and is waiting for the FridgeMap team to check it. There may be other food close by."
            : "It's no longer on FridgeMap. There may be other food close by."
        }
        action={<ButtonLink href="/map" arrow>See food nearby</ButtonLink>}
      />
    );
  }

  return (
    <article className="space-y-5">
      {justPosted ? (
        <section
          className="relative animate-pop-in overflow-hidden rounded-card border-2 border-deep bg-mint p-5"
          aria-live="polite"
        >
          <SparkleSticker className="absolute -right-2 -top-2 size-16 rotate-12 opacity-90" />
          <h2 className="pr-12 text-xl text-ink">Your food is live. Thank you!</h2>
          <p className="mt-1 text-sm text-ink-70">
            People nearby can see it on the map now. Share the link to reach more neighbours.
          </p>
          <div className="mt-4">
            <ShareButtons text={shareText} url={url} />
          </div>
        </section>
      ) : null}
      {/* Hero */}
      <div className={cn("relative overflow-hidden rounded-card border-2 border-hairline", PASTEL_BG[pastel])}>
        {photo ? (
          <div className="relative aspect-[16/10] w-full">
            <Image src={photo} alt="" fill sizes="(min-width: 672px) 640px, 100vw" className="object-cover" priority />
          </div>
        ) : (
          <div className="grid h-48 place-items-center sm:h-56">
            <FoodSticker tag={post.tags[0] ?? "other"} className={cn("size-28 animate-pop-in", !open && "opacity-60 grayscale")} />
            {post.tags[1] ? (
              <span className="absolute bottom-6 right-[calc(50%-5rem)] grid size-14 rotate-6 place-items-center rounded-full border-2 border-white bg-white shadow-soft-sm">
                <FoodSticker tag={post.tags[1]} className="size-9" />
              </span>
            ) : null}
          </div>
        )}
        <div className="absolute left-4 top-4 flex flex-wrap gap-1.5">
          {open && fresh === "fresh" ? <Badge tone="fresh" live>Just posted</Badge> : null}
          {open && fresh === "soon" ? <Badge tone="soon">Ending soon</Badge> : null}
          {allGone ? <Badge tone="gone">All gone</Badge> : null}
          {ended && !allGone ? <Badge tone="gone">Ended</Badge> : null}
          {post.kind === "spot_update" ? <Badge>Spot update</Badge> : null}
          {post.is_demo ? <Badge tone="demo">Example</Badge> : null}
        </div>
      </div>

      {/* Title */}
      <div>
        <h1 className="text-3xl leading-tight text-ink sm:text-4xl">{post.title}</h1>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {post.tags.map((t) => (
            <FoodTagBadge key={t} tag={t} />
          ))}
        </div>
      </div>

      {/* Status */}
      <section className="rounded-card-sm border-2 border-hairline bg-white p-5" aria-label="Portions and time">
        {allGone ? (
          <p className="text-lg text-ink">All gone, thank you! 🎉</p>
        ) : ended ? (
          <p className="text-lg text-ink">This pickup window has ended.</p>
        ) : (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <Countdown endsAt={post.ends_at} className="text-base" />
              {now !== null ? (
                <span className="inline-flex items-center gap-1.5 text-sm text-ink-70">
                  <CalendarClock className="size-3.5" aria-hidden />
                  {notStarted ? `Pickup from ${clock(post.starts_at)} to ${clock(post.ends_at)}` : `Pickup until ${clock(post.ends_at)}`}
                </span>
              ) : null}
            </div>
            <PortionsBar left={post.portions_left} total={post.portions_total} />
          </>
        )}
        {now !== null ? <p className="mt-3 text-xs text-ink-muted">Posted {timeAgo(post.created_at, now)}</p> : null}
      </section>

      {/* Actions: reserve / your reservation / giver controls. Example posts get none. */}
      {post.is_demo ? (
        <ExampleNotice />
      ) : (
        <ReservePanel
          viewer={viewer}
          postId={post.id}
          authorId={post.author_id}
          lat={post.lat}
          lng={post.lng}
          approximate={approximate}
          portionsLeft={post.portions_left}
          portionsTotal={post.portions_total}
          open={open}
          live={inWindow}
          allGone={allGone}
          onLocalChange={patch}
        />
      )}
      {!open || post.is_demo ? (
        <ButtonLink
          href="/map"
          size="lg"
          variant={inWindow && !post.is_demo ? "ghost" : "primary"}
          arrow
          className="w-full"
        >
          {post.is_demo ? "Find real food nearby" : "Find other food nearby"}
        </ButtonLink>
      ) : null}

      {/* Where */}
      <section className="overflow-hidden rounded-card-sm border-2 border-hairline bg-white" aria-label="Where">
        <div className="relative h-48">
          <LazyMiniMap lat={post.lat} lng={post.lng} approximate={approximate}>
            <span className="grid size-11 place-items-center rounded-full border-[3px] border-ink bg-accent shadow-soft">
              <span className="grid size-8 place-items-center rounded-full bg-white">
                <FoodSticker tag={post.tags[0] ?? "other"} className="size-6" />
              </span>
            </span>
          </LazyMiniMap>
        </div>
        <div className="space-y-2 p-5">
          <p className="inline-flex items-center gap-1.5 text-ink">
            <MapPin className="size-4" aria-hidden />
            {post.area_label ?? "Pickup spot"}
          </p>
          {approximate ? (
            <p className="flex gap-2 text-sm leading-relaxed text-ink-70">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
              This is the rough area. The exact pickup spot is shared with people who reserve.
            </p>
          ) : null}
        </div>
      </section>

      {post.note ? (
        <section className="rounded-card-sm bg-butter/70 p-5">
          <h2 className="mb-1 text-sm text-ink-70">Note from the giver</h2>
          <p className="whitespace-pre-line leading-relaxed text-ink">{post.note}</p>
        </section>
      ) : null}

      {post.spot ? (
        <Link
          href={`/s/${post.spot.id}`}
          className="group flex items-center gap-4 rounded-card-sm border-2 border-hairline bg-white p-4 transition-all hover:-translate-y-0.5 hover:shadow-soft focus-visible:outline-2 focus-visible:outline-deep"
        >
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-sky">
            <FridgeSticker className="size-8" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs text-ink-muted">Stocked at</span>
            <span className="block truncate text-ink">{post.spot.name}</span>
          </span>
          <ChevronRight className="size-5 text-ink-70 transition-transform group-hover:translate-x-1" aria-hidden />
        </Link>
      ) : null}

      {!post.is_demo ? (
        <section aria-label="Share">
          <h2 className="mb-2 text-sm text-ink-70">Know someone who could use this?</h2>
          <ShareButtons text={shareText} url={url} />
        </section>
      ) : null}

      <p className="flex gap-2 rounded-card-sm bg-section p-4 text-xs leading-relaxed text-ink-70">
        <ShieldCheck className="size-4 shrink-0 text-deep" aria-hidden />
        Food is shared by neighbours, not checked by FridgeMap. Look, smell and trust your gut before eating, and keep cooked food cool.
      </p>

      {!post.is_demo ? <ReportButton postId={post.id} authorId={post.author_id} /> : null}
    </article>
  );
}

/** Shown on example (demo) posts in place of "I'm coming" and directions. */
function ExampleNotice() {
  return (
    <section className="rounded-card-sm border-2 border-[#1E4E8C]/20 bg-sky p-5" aria-label="Example post">
      <h2 className="text-lg text-ink">This is an example post</h2>
      <p className="mt-1 leading-relaxed text-ink-70">
        It shows how FridgeMap works. There&apos;s no food at this place, so it can&apos;t be reserved and there are no
        directions.
      </p>
    </section>
  );
}

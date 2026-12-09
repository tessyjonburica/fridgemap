"use client";

import Link from "next/link";
import { ProfileAvatar } from "@/components/avatars/profile-characters";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarPlus, MapPinPlus, Navigation, PartyPopper, Plus } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { PASTEL_BG, pastelForTags } from "@/lib/food";
import { timeAgo, timeLeft } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import { POST_FIELDS, type PostDetail } from "@/lib/queries/detail";
import {
  cancelReservation,
  extendPost,
  markAllGone,
  type Reservation,
  type ReservationError,
} from "@/lib/reservations";
import { useNow } from "@/hooks/use-now";
import { useAccountStatus } from "@/hooks/use-account-status";
import { BlockedNotice } from "@/components/safety/blocked-notice";
import { SPOT_KIND_LABEL, type SpotKind } from "@/lib/spots";
import { liveFields, usePostChanges } from "@/hooks/use-realtime-posts";
import { FoodSticker } from "@/components/stickers/stickers";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink, buttonStyles } from "@/components/ui/button";
import { Countdown } from "@/components/ui/countdown";
import { EmptyState } from "@/components/ui/empty-state";
import { PortionsBar } from "@/components/ui/portions-bar";
import { PostCardSkeleton } from "@/components/ui/skeleton";
import { StickerBurst } from "@/components/ui/sticker-burst";

type MyPost = Omit<PostDetail, "spot">;
type MyReservation = Pick<Reservation, "id" | "portions" | "status" | "created_at"> & { post: MyPost | null };

const portionsWord = (n: number) => (n === 1 ? "portion" : "portions");
const MAX_WINDOW_MS = 8 * 60 * 60_000;

function isLive(p: Pick<MyPost, "status" | "ends_at">, now: number | null) {
  return p.status === "active" && (now === null || !timeLeft(p.ends_at, now).ended);
}

export function MyFood({ userId }: { userId: string }) {
  const queryClient = useQueryClient();
  const now = useNow();

  const posts = useQuery({
    queryKey: ["my-posts", userId],
    queryFn: async () => {
      const { data, error } = await createClient()
        .from("posts")
        .select(POST_FIELDS)
        .eq("author_id", userId)
        .order("created_at", { ascending: false })
        .limit(30);
      if (error) throw new Error(error.message);
      return (data ?? []) as MyPost[];
    },
    refetchInterval: 60_000,
  });

  const reservations = useQuery({
    queryKey: ["my-reservations", userId],
    queryFn: async () => {
      const { data, error } = await createClient()
        .from("reservations")
        .select(`id, portions, status, created_at, post:posts(${POST_FIELDS})`)
        .eq("user_id", userId)
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .limit(30);
      if (error) throw new Error(error.message);
      return (data ?? []) as unknown as MyReservation[];
    },
    refetchInterval: 60_000,
  });

  const account = useAccountStatus(userId);
  const spots = useQuery({
    queryKey: ["my-spots", userId],
    queryFn: async () => {
      const { data, error } = await createClient()
        .from("spots")
        .select("id, name, kind, status, area_label, created_at")
        .eq("suggested_by", userId)
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) throw new Error(error.message);
      return (data ?? []) as MySpot[];
    },
  });

  // Your own posts: portions drop live as people reserve.
  usePostChanges(`author_id=eq.${userId}`, (change) => {
    if (change.eventType !== "UPDATE") {
      queryClient.invalidateQueries({ queryKey: ["my-posts", userId] });
      return;
    }
    const row = change.new;
    queryClient.setQueryData<MyPost[]>(["my-posts", userId], (list) =>
      list?.map((p) => (p.id === row.id ? { ...p, ...liveFields(row) } : p)),
    );
  });

  // Posts you've reserved from: hear when they end or the giver marks them all gone.
  const reservedIds = useMemo(
    () => new Set((reservations.data ?? []).map((r) => r.post?.id).filter(Boolean)),
    [reservations.data],
  );
  usePostChanges(
    null,
    (change) => {
      if (change.eventType !== "UPDATE" || !reservedIds.has(change.new.id)) return;
      const row = change.new;
      queryClient.setQueryData<MyReservation[]>(["my-reservations", userId], (list) =>
        list?.map((r) => (r.post?.id === row.id ? { ...r, post: { ...r.post, ...liveFields(row) } } : r)),
      );
    },
    { enabled: reservedIds.size > 0 },
  );

  const upcoming = (reservations.data ?? []).filter((r) => r.post && isLive(r.post, now));
  const livePosts = (posts.data ?? []).filter((p) => isLive(p, now));
  const pastPosts = (posts.data ?? []).filter((p) => !isLive(p, now));

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between gap-3">
        <div className="flex items-center gap-3">
          <ProfileAvatar userId={userId} size="lg" className="max-sm:size-14" />
          <div>
          <h1 className="text-3xl leading-tight text-ink">My food</h1>
          <p className="mt-1 text-sm text-ink-70">What you&apos;re picking up and what you&apos;ve shared.</p>
          </div>
        </div>
        <ButtonLink href="/share" size="sm" icon={<Plus className="size-4" />}>
          Share food
        </ButtonLink>
      </div>

      {account.data?.is_blocked ? <BlockedNotice /> : null}

      <section aria-labelledby="picking-up" className="space-y-3">
        <h2 id="picking-up" className="text-xl text-ink">
          Picking up
        </h2>
        {reservations.isPending ? (
          <PostCardSkeleton />
        ) : reservations.error ? (
          <LoadError onRetry={() => reservations.refetch()} />
        ) : upcoming.length === 0 ? (
          <p className="rounded-card-sm bg-section p-4 text-sm text-ink-70">
            Nothing reserved right now.{" "}
            <Link href="/map" className="text-deep underline">
              Find food nearby
            </Link>
          </p>
        ) : (
          upcoming.map((r) => <ReservationCard key={r.id} reservation={r} userId={userId} />)
        )}
      </section>

      <section aria-labelledby="shared" className="space-y-3">
        <h2 id="shared" className="text-xl text-ink">
          Shared by you
        </h2>
        {posts.isPending ? (
          <>
            <PostCardSkeleton />
            <PostCardSkeleton />
          </>
        ) : posts.error ? (
          <LoadError onRetry={() => posts.refetch()} />
        ) : (posts.data ?? []).length === 0 ? (
          <EmptyState
            mood="curious"
            title="You haven't shared yet"
            description="Extra food at home, at work or after an event? Post it in under a minute."
            action={<ButtonLink href="/share" size="sm" arrow>Share food</ButtonLink>}
          />
        ) : (
          <>
            {livePosts.map((p) => (
              <GiverCard key={p.id} post={p} userId={userId} />
            ))}
            {pastPosts.length > 0 ? (
              <div className="space-y-2 pt-2">
                <h3 className="text-sm text-ink-70">Earlier</h3>
                {pastPosts.map((p) => (
                  <PastCard key={p.id} post={p} />
                ))}
              </div>
            ) : null}
          </>
        )}
      </section>

      <section aria-labelledby="my-spots" className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <h2 id="my-spots" className="text-xl text-ink">
            Spots you suggested
          </h2>
          <Link href="/suggest-spot" className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm text-deep hover:bg-black/5">
            <MapPinPlus className="size-4" aria-hidden />
            Suggest a spot
          </Link>
        </div>
        {spots.isPending ? null : (spots.data ?? []).length === 0 ? (
          <p className="rounded-card-sm bg-section p-4 text-sm text-ink-70">
            Know a community fridge or food bank? Add it so neighbours can find it.
          </p>
        ) : (
          (spots.data ?? []).map((s) => <SpotSuggestionRow key={s.id} spot={s} />)
        )}
      </section>
    </div>
  );
}

type MySpot = { id: string; name: string; kind: SpotKind; status: "pending" | "approved" | "rejected"; area_label: string | null; created_at: string };

function SpotSuggestionRow({ spot }: { spot: MySpot }) {
  const label = spot.status === "approved" ? "On the map" : spot.status === "rejected" ? "Not added" : "Waiting for review";
  const inner = (
    <>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-ink">{spot.name}</span>
        <span className="block text-xs text-ink-muted">
          {SPOT_KIND_LABEL[spot.kind]}
          {spot.area_label ? ` · ${spot.area_label}` : ""}
        </span>
      </span>
      <Badge tone={spot.status === "approved" ? "fresh" : spot.status === "rejected" ? "gone" : "soon"}>{label}</Badge>
    </>
  );
  const cls = "flex items-center gap-3 rounded-card-sm border border-hairline bg-white/70 p-3";
  return spot.status === "approved" ? (
    <Link href={`/s/${spot.id}`} className={cn(cls, "transition-colors hover:bg-white")}>
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-card-sm bg-section p-4 text-sm text-ink-70">
      Couldn&apos;t load this.
      <Button size="sm" variant="ghost" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

function Thumb({ tags, dim = false }: { tags: string[]; dim?: boolean }) {
  return (
    <span className={cn("grid size-14 shrink-0 place-items-center rounded-2xl", PASTEL_BG[pastelForTags(tags)])}>
      <FoodSticker tag={tags[0] ?? "other"} className={cn("size-10", dim && "opacity-60 grayscale")} />
    </span>
  );
}

function ReservationCard({ reservation, userId }: { reservation: MyReservation; userId: string }) {
  const post = reservation.post!;
  const queryClient = useQueryClient();
  const [confirm, setConfirm] = useState(false);
  const cancel = useMutation<unknown, ReservationError>({
    mutationFn: () => cancelReservation(post.id),
    onSuccess: () => {
      queryClient.setQueryData<MyReservation[]>(["my-reservations", userId], (list) =>
        list?.filter((r) => r.id !== reservation.id),
      );
      queryClient.invalidateQueries({ queryKey: ["my-reservation", post.id] });
    },
  });

  return (
    <article className="space-y-3 rounded-card-sm border-2 border-deep/20 bg-mint/60 p-4">
      <Link href={`/p/${post.id}`} className="group flex items-center gap-3">
        <Thumb tags={post.tags} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-lg text-ink group-hover:underline">{post.title}</span>
          <span className="block text-sm text-ink-70">
            {reservation.portions} {portionsWord(reservation.portions)} saved
            {post.area_label ? ` · ${post.area_label}` : ""}
          </span>
        </span>
      </Link>
      <Countdown endsAt={post.ends_at} />
      {confirm ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="danger" size="sm" loading={cancel.isPending} onClick={() => cancel.mutate()}>
            Yes, cancel it
          </Button>
          <Button variant="subtle" size="sm" onClick={() => setConfirm(false)} disabled={cancel.isPending}>
            Keep it
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <ButtonLink href={`/p/${post.id}`} size="sm">
            <Navigation className="size-4" aria-hidden />
            Pickup details
          </ButtonLink>
          <Button variant="subtle" size="sm" onClick={() => setConfirm(true)}>
            Cancel
          </Button>
        </div>
      )}
      {cancel.error ? <p className="text-sm text-error" role="alert">{cancel.error.message}</p> : null}
    </article>
  );
}

function GiverCard({ post, userId }: { post: MyPost; userId: string }) {
  const queryClient = useQueryClient();
  const now = useNow();
  const [confirm, setConfirm] = useState(false);
  const [thanked, setThanked] = useState(false);
  const reserved = Math.max(0, post.portions_total - post.portions_left);

  const update = (fields: Partial<MyPost>) =>
    queryClient.setQueryData<MyPost[]>(["my-posts", userId], (list) =>
      list?.map((p) => (p.id === post.id ? { ...p, ...fields } : p)),
    );

  const allGone = useMutation<unknown, ReservationError>({
    mutationFn: () => markAllGone(post.id),
    onSuccess: () => {
      setThanked(true);
      // Let the thank-you play before the card moves to "Earlier".
      setTimeout(() => update({ status: "all_gone", portions_left: 0 }), 2200);
    },
  });

  const extend = useMutation<string, ReservationError, number>({
    mutationFn: async (ms) => {
      const latest = Date.now() + MAX_WINDOW_MS - 60_000;
      const endsAt = new Date(Math.min(Date.parse(post.ends_at) + ms, latest)).toISOString();
      await extendPost(post.id, endsAt);
      return endsAt;
    },
    onSuccess: (endsAt) => update({ ends_at: endsAt }),
  });

  const canExtend = now !== null && Date.parse(post.ends_at) < now + MAX_WINDOW_MS - 5 * 60_000;

  if (thanked) {
    return (
      <article className="relative overflow-hidden rounded-card-sm border-2 border-deep bg-mint p-6 text-center" aria-live="polite">
        <StickerBurst />
        <PartyPopper className="mx-auto size-7 text-deep" aria-hidden />
        <p className="mt-2 animate-pop-in text-xl text-ink">All gone, thank you!</p>
        <p className="mt-1 text-sm text-ink-70">&ldquo;{post.title}&rdquo; is off the map.</p>
      </article>
    );
  }

  return (
    <article className="space-y-3 rounded-card-sm border-2 border-hairline bg-white p-4">
      <Link href={`/p/${post.id}`} className="group flex items-center gap-3">
        <Thumb tags={post.tags} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-lg text-ink group-hover:underline">{post.title}</span>
          <span className="block text-sm text-ink-70">
            {reserved === 0 ? "No reservations yet" : `${reserved} ${portionsWord(reserved)} reserved`}
          </span>
        </span>
        <Badge tone="fresh" live>
          Live
        </Badge>
      </Link>
      <PortionsBar left={post.portions_left} total={post.portions_total} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Countdown endsAt={post.ends_at} />
        {canExtend ? (
          <div className="flex gap-1.5">
            {[30, 60].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => extend.mutate(m * 60_000)}
                disabled={extend.isPending}
                className={buttonStyles({ variant: "ghost", size: "sm", className: "h-9 px-3 text-sm" })}
              >
                <CalendarPlus className="size-3.5" aria-hidden />
                {m === 30 ? "+30 min" : "+1 h"}
              </button>
            ))}
          </div>
        ) : null}
      </div>
      {confirm ? (
        <div className="space-y-2 rounded-2xl bg-section p-3">
          <p className="text-sm text-ink-70">Mark it as all gone? It comes off the map straight away.</p>
          <div className="grid grid-cols-2 gap-2">
            <Button size="sm" loading={allGone.isPending} onClick={() => allGone.mutate()}>
              Yes, all gone
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setConfirm(false)} disabled={allGone.isPending}>
              Not yet
            </Button>
          </div>
        </div>
      ) : (
        <Button size="md" className="w-full" onClick={() => setConfirm(true)}>
          All gone
        </Button>
      )}
      {allGone.error || extend.error ? (
        <p className="text-sm text-error" role="alert">
          {(allGone.error ?? extend.error)?.message}
        </p>
      ) : null}
    </article>
  );
}

function PastCard({ post }: { post: MyPost }) {
  const now = useNow();
  const given = post.status === "all_gone" ? null : post.portions_total - post.portions_left;
  const label =
    post.status === "all_gone"
      ? "All gone"
      : post.status === "hidden"
        ? "Taken down"
        : "Ended";
  return (
    <Link
      href={`/p/${post.id}`}
      className="flex items-center gap-3 rounded-card-sm border border-hairline bg-white/70 p-3 transition-colors hover:bg-white"
    >
      <Thumb tags={post.tags} dim />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-ink">{post.title}</span>
        <span className="block text-xs text-ink-muted">
          {now !== null ? `Shared ${timeAgo(post.created_at, now)}` : " "}
          {given !== null && given > 0 ? ` · ${given} of ${post.portions_total} reserved` : ""}
        </span>
      </span>
      <Badge tone="gone">{label}</Badge>
    </Link>
  );
}


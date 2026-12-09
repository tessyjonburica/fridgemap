"use client";

import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CircleCheck, MapPin, Navigation, PartyPopper, StickyNote } from "lucide-react";
import { directionsUrl } from "@/lib/share";
import { RouteButton } from "@/components/map/route-button";
import {
  MAX_PORTIONS_PER_RESERVATION,
  cancelReservation,
  fetchMyReservation,
  fetchPickupDetails,
  markAllGone,
  reservePortions,
  type ReservationError,
} from "@/lib/reservations";
import { useSessionUser } from "@/hooks/use-session-user";
import { useAccountStatus } from "@/hooks/use-account-status";
import { BlockedNotice } from "@/components/safety/blocked-notice";
import type { LivePostFields } from "@/hooks/use-realtime-posts";
import { Button, ButtonLink, buttonStyles } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Stepper } from "@/components/ui/stepper";
import { StickerBurst } from "@/components/ui/sticker-burst";
import { SparkleSticker } from "@/components/stickers/stickers";

type Props = {
  /** The server's view of the session, so the right panel is in the first paint. */
  viewer?: { id: string; email: string | null } | null;
  postId: string;
  authorId: string | null;
  lat: number;
  lng: number;
  approximate: boolean;
  portionsLeft: number;
  portionsTotal: number;
  /** Active, inside its window, with portions left. */
  open: boolean;
  /** Active and inside its window (portions may be 0). */
  live: boolean;
  allGone: boolean;
  /** Patch the page's live post data straight away; Realtime confirms it a moment later. */
  onLocalChange: (patch: Partial<LivePostFields>) => void;
};

const portionsWord = (n: number) => (n === 1 ? "portion" : "portions");

/** "I'm coming" and everything after it: reserve, see the pickup spot, cancel; or, for the giver, All gone. */
export function ReservePanel(props: Props) {
  const session = useSessionUser(props.viewer);

  if (session.status === "loading") {
    return <Skeleton className="h-14 w-full rounded-full" />;
  }
  if (session.status === "out") {
    return props.open ? <SignedOut {...props} /> : null;
  }
  if (props.authorId && props.authorId === session.id) {
    return <GiverPanel {...props} />;
  }
  return <FinderPanel {...props} userId={session.id} />;
}

function DirectionsLink({ lat, lng, label }: { lat: number; lng: number; label: string }) {
  return (
    <a
      href={directionsUrl(lat, lng)}
      target="_blank"
      rel="noopener noreferrer"
      className={buttonStyles({ variant: "ghost", size: "lg", className: "w-full" })}
    >
      <Navigation className="size-5" aria-hidden />
      {label}
    </a>
  );
}

function SignedOut({ postId, lat, lng, approximate }: Props) {
  return (
    <div className="space-y-2">
      <div className="grid gap-2 sm:grid-cols-2">
        <ButtonLink href={`/signin?next=${encodeURIComponent(`/p/${postId}`)}`} size="lg">
          I&apos;m coming
        </ButtonLink>
        <DirectionsLink lat={lat} lng={lng} label={approximate ? "Directions to the area" : "Directions"} />
      </div>
      <p className="text-center text-xs text-ink-muted">
        Sign in with your email to save a portion. It takes a few seconds and needs no password.
      </p>
    </div>
  );
}

function FinderPanel({ userId, ...props }: Props & { userId: string }) {
  const { postId, open, live, allGone, portionsLeft, lat, lng, approximate } = props;
  const queryClient = useQueryClient();
  const maxPick = Math.max(1, Math.min(MAX_PORTIONS_PER_RESERVATION, portionsLeft));
  const [wanted, setWanted] = useState(1);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [justReserved, setJustReserved] = useState(false);
  const portions = Math.min(wanted, maxPick);

  const reservationKey = ["my-reservation", postId, userId];
  const reservation = useQuery({
    queryKey: reservationKey,
    queryFn: () => fetchMyReservation(postId, userId),
  });
  const account = useAccountStatus(userId);
  const reserved = reservation.data ?? null;

  const pickup = useQuery({
    queryKey: ["pickup", postId, userId, reserved?.id ?? "none"],
    queryFn: () => fetchPickupDetails(postId),
    enabled: !!reserved,
  });

  const reserve = useMutation<unknown, ReservationError>({
    mutationFn: () => reservePortions(postId, portions),
    onSuccess: (res) => {
      queryClient.setQueryData(reservationKey, res);
      // Realtime may already have delivered the new count, so re-read it rather than subtract.
      queryClient.invalidateQueries({ queryKey: ["post-live", postId] });
      setJustReserved(true);
      queryClient.invalidateQueries({ queryKey: ["my-reservations"] });
    },
    onError: (err) => {
      // The count on screen was out of date; fetch the real one.
      if (err.code === "not_enough_portions" || err.code === "post_not_active") {
        queryClient.invalidateQueries({ queryKey: ["post-live", postId] });
      }
      if (err.code === "already_reserved") reservation.refetch();
    },
  });

  const cancel = useMutation<unknown, ReservationError>({
    mutationFn: () => cancelReservation(postId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["post-live", postId] });
      queryClient.setQueryData(reservationKey, null);
      setConfirmCancel(false);
      setJustReserved(false);
      reserve.reset();
      queryClient.invalidateQueries({ queryKey: ["my-reservations"] });
    },
  });

  if (reservation.isPending) return <Skeleton className="h-14 w-full rounded-full" />;

  if (reserved) {
    const exact = pickup.data?.is_exact ?? !approximate;
    const to = pickup.data ? { lat: pickup.data.lat, lng: pickup.data.lng } : { lat, lng };
    return (
      <section
        className="relative overflow-hidden rounded-card border-2 border-deep bg-mint p-5"
        aria-live="polite"
        aria-label="Your reservation"
      >
        {justReserved ? <StickerBurst /> : null}
        <SparkleSticker className="absolute -right-2 -top-2 size-14 rotate-12 opacity-90" />
        <p className="inline-flex items-center gap-1.5 text-sm text-deep">
          <CircleCheck className="size-4" aria-hidden />
          {live ? "You're coming" : "Your reservation"}
        </p>
        <h2 className={"mt-1 pr-10 text-2xl leading-tight text-ink" + (justReserved ? " animate-pop-in" : "")}>
          {reserved.portions} {portionsWord(reserved.portions)} saved for you
        </h2>
        <p className="mt-1 text-sm text-ink-70">
          {live
            ? "Head over before the pickup window ends. If plans change, cancel so someone else can have it."
            : allGone
              ? "The giver has marked this as all gone."
              : "This pickup window has ended."}
        </p>

        <div className="mt-4 space-y-2 rounded-card-sm bg-white/80 p-4">
          {pickup.isPending ? (
            <>
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
            </>
          ) : (
            <>
              <p className="flex gap-2 text-ink">
                <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
                <span>
                  {pickup.data?.address ?? (exact ? "At the pin on the map" : "Exact spot not shared yet")}
                </span>
              </p>
              {pickup.data?.pickup_instructions ? (
                <p className="flex gap-2 text-sm leading-relaxed text-ink-70">
                  <StickyNote className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span className="whitespace-pre-line">{pickup.data.pickup_instructions}</span>
                </p>
              ) : null}
            </>
          )}
        </div>

        {live ? (
          <div className="mt-4 space-y-2">
            <RouteButton
              lat={to.lat}
              lng={to.lng}
              approximate={!exact}
              label={pickup.data?.address ?? (exact ? "The pickup spot" : "The pickup area (exact spot not shared yet)")}
            >
              {exact ? "Show me the way" : "Show the way to the area"}
            </RouteButton>
            {confirmCancel ? (
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <Button variant="danger" size="sm" loading={cancel.isPending} onClick={() => cancel.mutate()}>
                  Yes, cancel my reservation
                </Button>
                <Button variant="subtle" size="sm" onClick={() => setConfirmCancel(false)} disabled={cancel.isPending}>
                  Keep it
                </Button>
              </div>
            ) : (
              <Button variant="subtle" size="sm" className="w-full" onClick={() => setConfirmCancel(true)}>
                Can&apos;t make it? Cancel
              </Button>
            )}
            {cancel.error ? <p className="text-center text-sm text-error" role="alert">{cancel.error.message}</p> : null}
          </div>
        ) : null}
      </section>
    );
  }

  if (!open) return null;
  if (account.data?.is_blocked || reserve.error?.code === "blocked") return <BlockedNotice />;

  return (
    <div className="space-y-3 rounded-card-sm border-2 border-hairline bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-ink">How many portions?</p>
        <Stepper
          value={portions}
          min={1}
          max={maxPick}
          onChange={setWanted}
          label="Portions to reserve"
          unit={portionsWord}
        />
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <Button size="lg" loading={reserve.isPending} onClick={() => reserve.mutate()}>
          I&apos;m coming
        </Button>
        <DirectionsLink lat={lat} lng={lng} label={approximate ? "Directions to the area" : "Directions"} />
      </div>
      {reserve.error ? (
        <p className="text-center text-sm text-error" role="alert">
          {reserve.error.message}
        </p>
      ) : (
        <p className="text-center text-xs text-ink-muted">
          Up to {MAX_PORTIONS_PER_RESERVATION} per person, so there&apos;s enough to go round.
          {approximate ? " You'll see the exact pickup spot once you reserve." : ""}
        </p>
      )}
    </div>
  );
}

function GiverPanel({ postId, portionsLeft, portionsTotal, live, onLocalChange }: Props) {
  const queryClient = useQueryClient();
  const [confirm, setConfirm] = useState(false);
  const [thanked, setThanked] = useState(false);
  const done = useMutation<unknown, ReservationError>({
    mutationFn: () => markAllGone(postId),
    onSuccess: () => {
      onLocalChange({ status: "all_gone", portions_left: 0 });
      setThanked(true);
      setConfirm(false);
      queryClient.invalidateQueries({ queryKey: ["my-posts"] });
    },
  });
  const reserved = Math.max(0, portionsTotal - portionsLeft);

  if (thanked) {
    return (
      <section className="relative overflow-hidden rounded-card border-2 border-deep bg-mint p-6 text-center" aria-live="polite">
        <StickerBurst />
        <PartyPopper className="mx-auto size-8 text-deep" aria-hidden />
        <h2 className="mt-2 animate-pop-in text-2xl text-ink">All gone, thank you!</h2>
        <p className="mt-1 text-sm text-ink-70">You helped your neighbours today. It&apos;s off the map now.</p>
        <ButtonLink href="/me" variant="ghost" size="sm" className="mt-4">
          See my food
        </ButtonLink>
      </section>
    );
  }

  if (!live) {
    return (
      <p className="rounded-card-sm bg-section p-4 text-center text-sm text-ink-70">
        This is your post. <Link href="/me" className="underline">See all your food</Link>
      </p>
    );
  }

  return (
    <section className="space-y-3 rounded-card-sm border-2 border-hairline bg-white p-5" aria-label="Your post">
      <div>
        <p className="text-sm text-ink-70">This is your food</p>
        <p className="text-lg text-ink">
          {reserved === 0
            ? "No one has reserved yet."
            : `${reserved} ${portionsWord(reserved)} reserved so far.`}
        </p>
      </div>
      {confirm ? (
        <div className="space-y-2">
          <p className="text-sm text-ink-70">Mark it as all gone? It comes off the map straight away.</p>
          <div className="grid gap-2 sm:grid-cols-2">
            <Button size="lg" loading={done.isPending} onClick={() => done.mutate()}>
              Yes, all gone
            </Button>
            <Button variant="ghost" size="lg" onClick={() => setConfirm(false)} disabled={done.isPending}>
              Not yet
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          <Button size="lg" onClick={() => setConfirm(true)}>
            All gone
          </Button>
          <ButtonLink href="/me" variant="ghost" size="lg">
            My food
          </ButtonLink>
        </div>
      )}
      {done.error ? <p className="text-center text-sm text-error" role="alert">{done.error.message}</p> : null}
    </section>
  );
}

"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { LocateFixed, Plus, RotateCw } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { DEFAULT_CENTER, distanceMeters, roundCoord, type LatLng } from "@/lib/geo";
import { formatDistance, timeLeft } from "@/lib/format";
import { fetchNearbyPosts, fetchNearbySpots } from "@/lib/queries/nearby";
import { useNow } from "@/hooks/use-now";
import { useGeolocation } from "@/hooks/use-geolocation";
import { useRealtimeNearby } from "@/hooks/use-realtime-posts";
import { useMediaQuery } from "@/hooks/use-media-query";
import { Sheet, type SheetSnap } from "@/components/ui/sheet";
import { Button, ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { PostCardSkeleton } from "@/components/ui/skeleton";
import { PostCard } from "@/components/posts/post-card";
import { SpotCard } from "@/components/posts/spot-card";
import { FridgeSticker } from "@/components/stickers/stickers";
import { SearchBox } from "@/components/map/search-box";
import { Filters, FILTER_TAGS, type FilterId } from "@/components/map/filters";
import { AccountButton } from "@/components/auth/account-button";
import type { FridgeMapHandle, MapViewport } from "@/components/map/fridge-map";

// MapLibre needs the browser (WebGL), so the map is never server-rendered.
const FridgeMap = dynamic(() => import("@/components/map/fridge-map").then((m) => m.FridgeMap), {
  ssr: false,
  loading: () => <div className="h-full w-full bg-[#F4F1E3]" aria-label="Loading map" />,
});

function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="flex shrink-0 items-center gap-2 text-lg" aria-label="FridgeMap home">
      <span className="grid size-9 place-items-center rounded-full bg-mint">
        <FridgeSticker className="size-6" />
      </span>
      {compact ? null : (
        <span>
          <span className="text-deep">Fridge</span>Map
        </span>
      )}
    </Link>
  );
}

export function MapApp() {
  const now = useNow();
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const mapRef = useRef<FridgeMapHandle>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const geo = useGeolocation();

  const [viewport, setViewport] = useState<MapViewport>({ center: DEFAULT_CENTER, radius: 15_000, zoom: 11.5 });
  const [filter, setFilter] = useState<FilterId>("all");
  const [selected, setSelected] = useState<{ id: string; kind: "post" | "spot" } | null>(null);
  const [snap, setSnap] = useState<SheetSnap>("half");

  // Rounded so small pans reuse cached results.
  const params = {
    lat: roundCoord(viewport.center.lat),
    lng: roundCoord(viewport.center.lng),
    radius: Math.round(viewport.radius / 500) * 500,
  };
  const tags = FILTER_TAGS[filter];

  const postsQuery = useQuery({
    queryKey: ["nearby-posts", params.lat, params.lng, params.radius, tags?.join(",") ?? "all"],
    queryFn: () => fetchNearbyPosts({ ...params, tags }),
    placeholderData: keepPreviousData,
    // Live updates arrive over Realtime; this is a safety net if the socket drops.
    refetchInterval: 120_000,
  });

  useRealtimeNearby();

  const spotsQuery = useQuery({
    queryKey: ["nearby-spots", params.lat, params.lng, params.radius],
    queryFn: () => fetchNearbySpots(params),
    placeholderData: keepPreviousData,
  });


  // Distances in the list are from you when you're in (or near) the area on the map.
  // If you've moved the map somewhere else, measure from the map centre instead, so
  // the cards agree with the "within X km" line (not "201 km" from where you are).
  const nearYou =
    geo.position !== null &&
    distanceMeters(geo.position, viewport.center) <= Math.max(viewport.radius * 1.5, 5_000);
  const origin: LatLng = nearYou && geo.position ? geo.position : viewport.center;

  const posts = useMemo(() => {
    const list = postsQuery.data ?? [];
    const live = now === null ? list : list.filter((p) => !timeLeft(p.ends_at, now).ended);
    if (filter === "ending" && now !== null) {
      return live.filter((p) => timeLeft(p.ends_at, now).minutes <= 60).sort((a, b) => a.ends_at.localeCompare(b.ends_at));
    }
    return byDistance(live, origin);
  }, [postsQuery.data, filter, now, origin]);

  const spots = useMemo(() => byDistance(spotsQuery.data ?? [], origin), [spotsQuery.data, origin]);
  const showSpotsList = filter === "spots";
  const mapPosts = showSpotsList ? [] : posts;
  // A spot with a live "just stocked" post already has that post's pin on top of it.
  const stockedSpotIds = new Set(mapPosts.map((p) => p.spot_id).filter(Boolean));
  const mapSpots = spots.filter((s) => !stockedSpotIds.has(s.id));

  const padding = isDesktop
    ? { top: 40, bottom: 40, left: 460, right: 40 }
    : { top: 120, bottom: typeof window === "undefined" ? 300 : Math.round(window.innerHeight * 0.5), left: 20, right: 20 };

  // Scroll only the list, never the page. On phones the lower part of the sheet is
  // off-screen, so bring the card to the top of the list rather than "nearest".
  const scrollCardIntoView = (id: string) => {
    requestAnimationFrame(() => {
      const card = listRef.current?.querySelector<HTMLElement>(`[data-item-id="${id}"]`);
      const scroller = card?.closest<HTMLElement>("[data-sheet-scroll]");
      if (!card || !scroller) return;
      const top = card.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - 12;
      const visible = top >= scroller.scrollTop && top + card.offsetHeight <= scroller.scrollTop + scroller.clientHeight;
      if (isDesktop && visible) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      scroller.scrollTo({ top, behavior: reduce ? "auto" : "smooth" });
    });
  };

  const selectFromMap = (id: string, kind: "post" | "spot") => {
    setSelected({ id, kind });
    if (kind === "spot" && filter !== "spots") setFilter("spots");
    if (kind === "post" && filter === "spots") setFilter("all");
    if (!isDesktop && snap === "peek") setSnap("half");
    scrollCardIntoView(id);
  };

  const selectFromList = (id: string, kind: "post" | "spot", at: LatLng) => {
    setSelected({ id, kind });
    mapRef.current?.flyTo(at, 15);
    if (!isDesktop) setSnap("half");
  };

  const locateMe = async () => {
    const p = await geo.locate();
    if (p) mapRef.current?.flyTo(p, 14);
  };

  const count = showSpotsList ? spots.length : posts.length;
  const loading = (showSpotsList ? spotsQuery.isPending : postsQuery.isPending) && count === 0;
  const error = showSpotsList ? spotsQuery.error : postsQuery.error;
  const hasDemo = posts.some((p) => p.is_demo) || spots.some((s) => s.is_demo);

  const header = (
    <div className="space-y-3">
      {isDesktop ? (
        <div className="flex items-center justify-between gap-3">
          <Logo />
          <div className="flex items-center gap-1.5">
            <AccountButton />
            <ButtonLink href="/share" size="sm" icon={<Plus className="size-4" />}>
              Share food
            </ButtonLink>
          </div>
        </div>
      ) : null}
      {isDesktop ? (
        <SearchBox near={viewport.center} onPick={(p) => mapRef.current?.flyTo(p.center, 14)} />
      ) : null}
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl leading-tight">{showSpotsList ? "Spots near you" : "Food near you"}</h1>
          <p className="text-sm text-ink-70" aria-live="polite">
            {loading
              ? "Looking around…"
              : `${count} ${showSpotsList ? (count === 1 ? "spot" : "spots") : count === 1 ? "post" : "posts"} within ${formatDistance(viewport.radius)}${nearYou ? " of you" : geo.position ? " of the map centre" : ""}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {postsQuery.isFetching && !loading ? <RotateCw className="size-4 animate-spin text-ink-muted" aria-label="Updating" /> : null}
          <Badge tone="fresh" live>
            Live
          </Badge>
        </div>
      </div>
      <Filters value={filter} onChange={(f) => { setFilter(f); setSelected(null); }} />
    </div>
  );

  let list: React.ReactNode;
  if (error && count === 0) {
    list = (
      <EmptyState
        mood="sleepy"
        title="Couldn't load food"
        description="Something went wrong on our side or your connection dropped."
        action={
          <Button size="sm" icon={<RotateCw className="size-4" />} onClick={() => (showSpotsList ? spotsQuery.refetch() : postsQuery.refetch())}>
            Try again
          </Button>
        }
      />
    );
  } else if (loading) {
    list = (
      <div className="space-y-3">
        {[0, 1, 2, 3].map((i) => (
          <PostCardSkeleton key={i} />
        ))}
      </div>
    );
  } else if (count === 0) {
    list = showSpotsList ? (
      <EmptyState
        mood="curious"
        title="No spots here yet"
        description="Know a community fridge or food bank nearby? Help others find it."
        action={<ButtonLink href="/suggest-spot" size="sm" variant="outline">Suggest a spot</ButtonLink>}
      />
    ) : (
      <EmptyState
        mood="sleepy"
        title="Quiet around here"
        description="No food in this area right now. Zoom out, try another filter, or check back soon."
        action={<ButtonLink href="/share" size="sm" arrow>Share food</ButtonLink>}
      />
    );
  } else if (showSpotsList) {
    list = (
      <div className="space-y-3">
        {spots.map((s) => (
          <div key={s.id} data-item-id={s.id}>
            <SpotCard
              spot={{ ...s, distance_m: distanceFrom(origin, s) }}
              active={selected?.id === s.id}
              onSelect={() => selectFromList(s.id, "spot", { lat: s.lat, lng: s.lng })}
            />
            {selected?.id === s.id ? <DetailsLink href={`/s/${s.id}`} label="See this spot" /> : null}
          </div>
        ))}
        <p className="pt-2 text-center text-sm text-ink-70">
          Know another spot?{" "}
          <Link href="/suggest-spot" className="text-deep underline underline-offset-2">
            Suggest it
          </Link>
        </p>
      </div>
    );
  } else {
    list = (
      <div className="space-y-3">
        {posts.map((p, i) => (
          <div key={p.id} data-item-id={p.id} className="animate-slide-up" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
            <PostCard
              post={{ ...p, distance_m: distanceFrom(origin, p) }}
              active={selected?.id === p.id}
              onSelect={() => selectFromList(p.id, "post", { lat: p.lat, lng: p.lng })}
            />
            {selected?.id === p.id ? <DetailsLink href={`/p/${p.id}`} label="See details" /> : null}
          </div>
        ))}
      </div>
    );
  }

  return (
    <main id="main" className="fixed inset-0 overflow-hidden bg-paper">
      <div className="absolute inset-0">
        <FridgeMap
          ref={mapRef}
          posts={mapPosts}
          spots={mapSpots}
          selectedId={selected?.id ?? null}
          user={geo.position}
          now={now}
          padding={padding}
          onSelect={selectFromMap}
          onMapClick={() => setSelected(null)}
          onViewportChange={setViewport}
        />
      </div>

      {/* Mobile top bar */}
      {!isDesktop ? (
        <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center gap-2 p-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <div className="pointer-events-auto rounded-full border border-hairline bg-white p-1.5 shadow-soft-sm">
            <Logo compact />
          </div>
          <SearchBox
            near={viewport.center}
            onPick={(p) => mapRef.current?.flyTo(p.center, 14)}
            className="pointer-events-auto flex-1"
          />
          <ButtonLink href="/share" size="icon" aria-label="Share food" className="pointer-events-auto shadow-soft">
            <Plus className="size-5" />
          </ButtonLink>
          <AccountButton compact className="pointer-events-auto" />
        </header>
      ) : null}

      {/* Locate button */}
      <div
        className={cn(
          "absolute z-20",
          isDesktop ? "bottom-6 right-6" : "right-3",
        )}
        style={isDesktop ? undefined : { bottom: snap === "peek" ? 160 : "calc(50% + 12px)" }}
      >
        <Button
          variant="ghost"
          size="icon"
          onClick={locateMe}
          loading={geo.status === "locating"}
          aria-label="Show food near my location"
          className="bg-white shadow-soft"
        >
          {geo.status === "locating" ? null : <LocateFixed className="size-5 text-deep" />}
        </Button>
      </div>

      {geo.status === "denied" ? (
        <div className="absolute left-1/2 top-20 z-30 -translate-x-1/2 animate-pop-in rounded-full border border-hairline bg-white px-4 py-2 text-sm text-ink-70 shadow-soft md:left-[calc(50%+220px)]">
          Location is off. Search for an area instead.
        </div>
      ) : null}

      <Sheet header={header} snap={snap} onSnapChange={setSnap}>
        <div ref={listRef}>
          {hasDemo ? (
            <p className="mb-3 rounded-2xl bg-sky px-4 py-3 text-sm leading-relaxed text-[#1E4E8C]">
              Posts marked &ldquo;Example&rdquo; show how FridgeMap works. There&apos;s no food at them, so they can&apos;t be
              reserved.
            </p>
          ) : null}
          {list}
        </div>
      </Sheet>
    </main>
  );
}

function DetailsLink({ href, label }: { href: string; label: string }) {
  return (
    <ButtonLink href={href} size="sm" arrow className="mt-2 w-full animate-pop-in">
      {label}
    </ButtonLink>
  );
}

/** Nearest first, measured from the same point the cards show distances from. */
function byDistance<T extends { lat: number; lng: number }>(items: T[], origin: LatLng): T[] {
  return [...items].sort((a, b) => distanceMeters(origin, a) - distanceMeters(origin, b));
}

function distanceFrom(origin: LatLng, p: { lat: number; lng: number }) {
  // Server distance is from the rounded query centre; recompute from the exact origin.
  return distanceMeters(origin, p);
}

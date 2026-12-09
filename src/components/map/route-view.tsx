"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import "@/lib/map/worker";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Map, { AttributionControl, Layer, Marker, Source, type MapRef } from "react-map-gl/maplibre";
import type { StyleSpecification } from "maplibre-gl";
import { Car, Footprints, LocateFixed, MapPin, Navigation, TriangleAlert, X } from "lucide-react";
import { loadFridgeMapStyle } from "@/lib/map/style";
import { distanceMeters, type LatLng } from "@/lib/geo";
import { directionsUrl } from "@/lib/share";
import {
  TRAVEL_MODES,
  distanceToRoute,
  fetchRoute,
  formatDistance,
  formatDuration,
  type Route,
  type TravelMode,
} from "@/lib/directions";
import { cn } from "@/lib/utils/cn";
import { UserDot } from "./pins";

type Props = {
  to: LatLng;
  /** The pickup address, or a short description of the spot. */
  label: string;
  /** Only the area is known (the giver hasn't shared the exact spot). */
  approximate?: boolean;
  onClose: () => void;
};

type Located = { status: "locating" } | { status: "denied" | "unavailable" } | { status: "ok"; at: LatLng };

// Re-route when the finder strays this far from the line, at most this often.
const OFF_ROUTE_M = 60;
const REROUTE_EVERY_MS = 30_000;

const ModeIcon = ({ mode, className }: { mode: TravelMode; className?: string }) =>
  mode === "walk" ? <Footprints className={className} aria-hidden /> : <Car className={className} aria-hidden />;

/** Your location, the pickup, and the way between them, with a travel time. */
export function RouteView({ to, label, approximate = false, onClose }: Props) {
  const mapRef = useRef<MapRef>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [style, setStyle] = useState<StyleSpecification | null>(null);
  const [styleFailed, setStyleFailed] = useState(false);
  const [located, setLocated] = useState<Located>(() =>
    "geolocation" in navigator ? { status: "locating" } : { status: "unavailable" },
  );
  const [mode, setMode] = useState<TravelMode | null>(null);
  const [route, setRoute] = useState<Route | null>(null);
  const [loading, setLoading] = useState(false);
  const lastFetch = useRef<{ at: number; from: LatLng; mode: TravelMode } | null>(null);

  useEffect(() => {
    let alive = true;
    loadFridgeMapStyle()
      .then((s) => alive && setStyle(s))
      .catch(() => alive && setStyleFailed(true));
    return () => {
      alive = false;
    };
  }, []);

  // Escape closes; focus starts on the close button; the page behind doesn't scroll.
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  // Follow the finder as they move.
  useEffect(() => {
    if (!("geolocation" in navigator)) return;
    const id = navigator.geolocation.watchPosition(
      (pos) => setLocated({ status: "ok", at: { lat: pos.coords.latitude, lng: pos.coords.longitude } }),
      (err) => setLocated((prev) => (prev.status === "ok" ? prev : { status: err.code === 1 ? "denied" : "unavailable" })),
      { enableHighAccuracy: true, maximumAge: 10_000, timeout: 20_000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, []);

  const here = located.status === "ok" ? located.at : null;
  // Walking for anything under about 2.5 km as the crow flies, driving beyond.
  const effectiveMode: TravelMode = mode ?? (here && distanceMeters(here, to) > 2500 ? "drive" : "walk");

  // Fetch a route when we first know where you are, when the mode changes, and when you stray off it.
  useEffect(() => {
    if (!here) return;
    const last = lastFetch.current;
    const needed =
      !last ||
      last.mode !== effectiveMode ||
      (route !== null &&
        Date.now() - last.at > REROUTE_EVERY_MS &&
        distanceToRoute(here, route.coordinates) > OFF_ROUTE_M &&
        distanceMeters(here, last.from) > OFF_ROUTE_M);
    if (!needed) return;
    lastFetch.current = { at: Date.now(), from: here, mode: effectiveMode };
    const ctrl = new AbortController();
    setLoading(true);
    fetchRoute(here, to, effectiveMode, ctrl.signal)
      .then((r) => {
        setRoute(r);
        setLoading(false);
      })
      .catch(() => {});
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [here?.lat, here?.lng, effectiveMode, to.lat, to.lng]);

  const fit = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    const pts: [number, number][] = route ? [...route.coordinates] : [];
    pts.push([to.lng, to.lat]);
    if (here) pts.push([here.lng, here.lat]);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (pts.length === 1) {
      map.flyTo({ center: pts[0], zoom: 16, duration: reduce ? 0 : 600 });
      return;
    }
    let [w, s, e, n] = [180, 90, -180, -90];
    for (const [lng, lat] of pts) {
      w = Math.min(w, lng);
      e = Math.max(e, lng);
      s = Math.min(s, lat);
      n = Math.max(n, lat);
    }
    const sheet = window.innerWidth < 768 ? 280 : 90;
    map.fitBounds(
      [
        [w, s],
        [e, n],
      ],
      {
        padding: { top: 140, bottom: sheet, left: window.innerWidth < 768 ? 40 : 420, right: 50 },
        maxZoom: 17,
        duration: reduce ? 0 : 700,
      },
    );
  }, [route, here, to.lat, to.lng]);

  // Frame the whole trip whenever a new route arrives (not on every GPS tick).
  const fittedFor = useRef<Route | null>(null);
  useEffect(() => {
    if (!style || fittedFor.current === route) return;
    fittedFor.current = route;
    fit();
  }, [route, style, fit]);

  const routeGeo = useMemo(
    () =>
      route
        ? { type: "Feature" as const, properties: {}, geometry: { type: "LineString" as const, coordinates: route.coordinates } }
        : null,
    [route],
  );

  // Dotted "last few metres" from you to where the road route starts, and from its end to the pin.
  const gapsGeo = useMemo(() => {
    if (!route || route.kind !== "road") return null;
    const lines: [number, number][][] = [];
    const first = route.coordinates[0];
    const last = route.coordinates[route.coordinates.length - 1];
    if (here) lines.push([[here.lng, here.lat], first]);
    lines.push([last, [to.lng, to.lat]]);
    return {
      type: "Feature" as const,
      properties: {},
      geometry: { type: "MultiLineString" as const, coordinates: lines },
    };
  }, [route, here, to.lat, to.lng]);

  // Where the time bubble sits: halfway along the route.
  const middle = route ? route.coordinates[Math.floor(route.coordinates.length / 2)] : null;

  useMarchingTrail(mapRef, !!routeGeo && !!style);

  const straight = route?.kind === "straight";
  const status =
    located.status === "locating"
      ? "Finding where you are…"
      : located.status === "denied"
        ? "Allow location to see the way from where you are."
        : located.status === "unavailable"
          ? "We couldn't find your location. Check that location is on."
          : !route
            ? "Working out the way…"
            : null;

  return (
    <div role="dialog" aria-modal="true" aria-label="Directions to the pickup" className="fixed inset-0 z-50 bg-paper">
      <div className="absolute inset-0">
        {styleFailed ? (
          <div className="grid h-full place-items-center p-6 text-center text-ink-70">
            The map couldn&apos;t load. You can still open the route in Google Maps below.
          </div>
        ) : style ? (
          <Map
            ref={mapRef}
            mapStyle={style}
            initialViewState={{ latitude: to.lat, longitude: to.lng, zoom: 15 }}
            style={{ width: "100%", height: "100%" }}
            maxZoom={19}
            dragRotate={false}
            touchPitch={false}
            attributionControl={false}
            onLoad={fit}
          >
            {/* Top right: the trip card covers the bottom on phones. */}
            <AttributionControl position="top-right" compact customAttribution="Routes: FOSSGIS / OSRM" style={{ marginTop: 76 }} />
            {routeGeo ? (
              <Source id="fm-route" type="geojson" data={routeGeo}>
                <Layer
                  id="fm-route-casing"
                  type="line"
                  layout={{ "line-cap": "round", "line-join": "round" }}
                  paint={{ "line-color": "#0F3934", "line-width": ["interpolate", ["linear"], ["zoom"], 12, 6, 17, 13] }}
                />
                <Layer
                  id="fm-route-line"
                  type="line"
                  layout={{ "line-cap": "round", "line-join": "round" }}
                  paint={{
                    "line-color": straight ? "#FFFDF2" : "#5FC85A",
                    "line-width": ["interpolate", ["linear"], ["zoom"], 12, 3.5, 17, 8],
                    ...(straight ? { "line-dasharray": [1.2, 1.2] } : {}),
                  }}
                />
                {!straight ? (
                  <Layer
                    id="fm-route-trail"
                    type="line"
                    layout={{ "line-cap": "butt", "line-join": "round" }}
                    paint={{
                      "line-color": "#FFFFFF",
                      "line-opacity": 0.85,
                      "line-width": ["interpolate", ["linear"], ["zoom"], 12, 1.5, 17, 3],
                      "line-dasharray": [0, 4, 3],
                    }}
                  />
                ) : null}
              </Source>
            ) : null}
            {gapsGeo ? (
              <Source id="fm-route-gaps" type="geojson" data={gapsGeo}>
                <Layer
                  id="fm-route-gaps"
                  type="line"
                  layout={{ "line-cap": "round" }}
                  paint={{ "line-color": "#0F3934", "line-width": 3, "line-dasharray": [0.1, 2], "line-opacity": 0.7 }}
                />
              </Source>
            ) : null}

            {middle && route ? (
              <Marker longitude={middle[0]} latitude={middle[1]} anchor="bottom" offset={[0, -10]}>
                <span className="pointer-events-none flex items-center gap-1.5 rounded-full border-2 border-deep bg-white px-3 py-1 text-sm text-ink shadow-soft">
                  <ModeIcon mode={effectiveMode} className="size-4 text-deep" />
                  {straight ? "about " : ""}
                  {formatDuration(route.duration)}
                </span>
              </Marker>
            ) : null}

            <Marker longitude={to.lng} latitude={to.lat} anchor={approximate ? "center" : "bottom"}>
              {approximate ? (
                <span className="block size-24 rounded-full border-2 border-dashed border-deep/50 bg-accent/30" aria-label="Pickup area" role="img" />
              ) : (
                <span className="flex flex-col items-center" aria-label="Pickup spot" role="img">
                  <span className="grid size-11 place-items-center rounded-full border-[3px] border-white bg-deep text-white shadow-soft">
                    <MapPin className="size-5" aria-hidden />
                  </span>
                  <span className="-mt-1 size-3 rotate-45 bg-deep" />
                </span>
              )}
            </Marker>

            {here ? (
              <Marker longitude={here.lng} latitude={here.lat} anchor="center">
                <UserDot />
              </Marker>
            ) : null}
          </Map>
        ) : (
          <div className="h-full w-full animate-shimmer bg-[linear-gradient(90deg,#F4F1E3_0%,#FBF8EA_50%,#F4F1E3_100%)] bg-[length:200%_100%]" aria-hidden />
        )}
      </div>

      {/* Top bar: close and travel mode. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start gap-3 p-3 sm:p-4">
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="pointer-events-auto grid size-12 shrink-0 place-items-center rounded-full border-2 border-hairline bg-white text-ink shadow-soft hover:bg-section"
          aria-label="Close directions"
        >
          <X className="size-5" aria-hidden />
        </button>
        <div role="radiogroup" aria-label="How are you getting there?" className="pointer-events-auto flex rounded-full border-2 border-hairline bg-white p-1 shadow-soft">
          {TRAVEL_MODES.map((m) => {
            const on = effectiveMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setMode(m.id)}
                className={cn(
                  "flex h-10 items-center gap-2 rounded-full px-4 text-[15px] transition-colors",
                  on ? "bg-deep text-white" : "text-ink-70 hover:bg-section",
                )}
              >
                <ModeIcon mode={m.id} className="size-4" />
                {m.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Trip card: bottom sheet on phones, left card on wider screens. */}
      <section
        aria-live="polite"
        className="absolute inset-x-0 bottom-0 z-10 rounded-t-card border-t-2 border-hairline bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-soft md:inset-x-auto md:bottom-auto md:left-4 md:top-20 md:w-[380px] md:rounded-card md:border-2"
      >
        {status ? (
          <p className="text-ink">{status}</p>
        ) : route ? (
          <>
            <p className="flex items-baseline gap-2">
              <span className="text-3xl leading-none text-ink">
                {straight ? "About " : ""}
                {formatDuration(route.duration)}
              </span>
              <span className="text-ink-70">· {formatDistance(route.distance)}</span>
              {loading ? <span className="text-xs text-ink-muted">updating…</span> : null}
            </p>
            <p className="mt-1 text-sm text-ink-70">
              {effectiveMode === "walk" ? "Walking" : "Driving, without traffic. Allow extra time at rush hour."}
            </p>
            {straight ? (
              <p className="mt-3 flex gap-2 rounded-card-sm bg-butter p-3 text-sm text-ink">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                Street-by-street routes are unavailable right now. The dashed line points the way and the time is a rough guess.
              </p>
            ) : null}
          </>
        ) : null}

        <p className="mt-3 flex gap-2 text-sm text-ink">
          <MapPin className="mt-0.5 size-4 shrink-0 text-deep" aria-hidden />
          <span className="line-clamp-2">{label}</span>
        </p>

        <div className="mt-4 grid grid-cols-[auto_1fr] gap-2">
          <button
            type="button"
            onClick={fit}
            className="grid size-12 place-items-center rounded-full border-2 border-hairline bg-white text-ink hover:bg-section"
            aria-label="Show the whole route"
          >
            <LocateFixed className="size-5" aria-hidden />
          </button>
          <a
            href={directionsUrl(to.lat, to.lng)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full border-2 border-deep/25 bg-white px-5 text-[15px] text-ink hover:bg-section"
          >
            <Navigation className="size-4" aria-hidden />
            Open in Google Maps
          </a>
        </div>
      </section>
    </div>
  );
}

/** White dashes that march along the route towards the pickup, like a trail to follow. */
function useMarchingTrail(mapRef: React.RefObject<MapRef | null>, active: boolean) {
  useEffect(() => {
    if (!active || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // MapLibre can't animate dash offsets, so step through shifted dash patterns.
    const steps: number[][] = [
      [0, 4, 3],
      [0.5, 4, 2.5],
      [1, 4, 2],
      [1.5, 4, 1.5],
      [2, 4, 1],
      [2.5, 4, 0.5],
      [3, 4, 0],
      [0, 0.5, 3, 3.5],
      [0, 1, 3, 3],
      [0, 1.5, 3, 2.5],
      [0, 2, 3, 2],
      [0, 2.5, 3, 1.5],
      [0, 3, 3, 1],
      [0, 3.5, 3, 0.5],
    ];
    let step = -1;
    let frame = 0;
    const tick = (t: number) => {
      const next = Math.floor(t / 70) % steps.length;
      if (next !== step) {
        step = next;
        const map = mapRef.current?.getMap();
        if (map?.getLayer("fm-route-trail")) map.setPaintProperty("fm-route-trail", "line-dasharray", steps[step]);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [mapRef, active]);
}

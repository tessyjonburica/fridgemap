"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import Map, { Marker, NavigationControl, type MapRef } from "react-map-gl/maplibre";
import type { StyleSpecification } from "maplibre-gl";
import "@/lib/map/worker";
import { loadFridgeMapStyle } from "@/lib/map/style";
import { DEFAULT_CENTER, DEFAULT_ZOOM, radiusForBounds, type LatLng } from "@/lib/geo";
import { freshness } from "@/lib/format";
import type { NearbyPost, NearbySpot } from "@/lib/queries/nearby";
import { PostPin, SpotPin, UserDot, type PinTone } from "./pins";

export type MapViewport = { center: LatLng; radius: number; zoom: number };

export type FridgeMapHandle = {
  flyTo: (target: LatLng, zoom?: number) => void;
};

type Props = {
  posts: NearbyPost[];
  spots: NearbySpot[];
  selectedId: string | null;
  user: LatLng | null;
  now: number | null;
  /** Space covered by overlays (sheet/panel) so fly-to targets stay visible. */
  padding?: { top: number; bottom: number; left: number; right: number };
  onSelect: (id: string, kind: "post" | "spot") => void;
  onMapClick?: () => void;
  onViewportChange: (v: MapViewport) => void;
};

export const FridgeMap = forwardRef<FridgeMapHandle, Props>(function FridgeMap(
  { posts, spots, selectedId, user, now, padding, onSelect, onMapClick, onViewportChange },
  ref,
) {
  const mapRef = useRef<MapRef>(null);
  const [style, setStyle] = useState<StyleSpecification | null>(null);
  const [styleError, setStyleError] = useState(false);

  useEffect(() => {
    let alive = true;
    loadFridgeMapStyle()
      .then((s) => alive && setStyle(s))
      .catch(() => alive && setStyleError(true));
    return () => {
      alive = false;
    };
  }, []);

  useImperativeHandle(ref, () => ({
    flyTo: (target, zoom) => {
      const map = mapRef.current;
      if (!map) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      map.flyTo({
        center: [target.lng, target.lat],
        zoom: zoom ?? Math.max(map.getZoom(), 14),
        duration: reduce ? 0 : 900,
        essential: true,
        padding,
      });
    },
  }));

  // Keep the map's visual centre clear of the side panel / bottom sheet.
  const paddingKey = padding ? `${padding.top},${padding.right},${padding.bottom},${padding.left}` : "";
  useEffect(() => {
    if (padding) mapRef.current?.getMap().setPadding(padding);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paddingKey, style]);

  const report = () => {
    const map = mapRef.current;
    if (!map) return;
    const c = map.getCenter();
    const b = map.getBounds();
    const center = { lat: c.lat, lng: c.lng };
    onViewportChange({
      center,
      zoom: map.getZoom(),
      radius: radiusForBounds(center, { lat: b.getNorth(), lng: b.getEast() }),
    });
  };

  if (styleError) {
    return (
      <div className="grid h-full w-full place-items-center bg-section p-6 text-center text-ink-70 grid-texture-light">
        The map couldn&apos;t load. The list still works. Check your connection and refresh.
      </div>
    );
  }

  if (!style) {
    return <div className="h-full w-full animate-shimmer bg-[linear-gradient(90deg,#F4F1E3_0%,#FBF8EA_50%,#F4F1E3_100%)] bg-[length:200%_100%]" aria-label="Loading map" />;
  }

  return (
    <Map
      ref={mapRef}
      mapStyle={style}
      initialViewState={{ latitude: DEFAULT_CENTER.lat, longitude: DEFAULT_CENTER.lng, zoom: window.innerWidth < 768 ? DEFAULT_ZOOM - 0.75 : DEFAULT_ZOOM, padding }}
      style={{ width: "100%", height: "100%" }}
      minZoom={3}
      maxZoom={19}
      attributionControl={{ compact: true }}
      dragRotate={false}
      touchPitch={false}
      onLoad={report}
      onMoveEnd={report}
      onClick={() => onMapClick?.()}
    >
      <NavigationControl position="top-right" showCompass={false} style={{ marginTop: 84 }} />

      {spots.map((s) => (
        <Marker key={`s-${s.id}`} latitude={s.lat} longitude={s.lng} anchor="center">
          <SpotPin
            selected={selectedId === s.id}
            label={`${s.name}, ${s.area_label ?? ""}`}
            onClick={() => onSelect(s.id, "spot")}
          />
        </Marker>
      ))}

      {posts.map((p) => {
        const f = now === null ? "active" : freshness(p.created_at, p.ends_at, now);
        const tone: PinTone = f === "fresh" ? "fresh" : f === "soon" ? "soon" : "active";
        return (
          <Marker
            key={`p-${p.id}`}
            latitude={p.lat}
            longitude={p.lng}
            anchor="bottom"
            style={{ zIndex: selectedId === p.id ? 20 : 1 }}
          >
            {/* New pins pop in (the wrapper animates so the pin's own hover/selected scale is untouched). */}
            <span className="block animate-pop-in" style={{ transformOrigin: "50% 100%" }}>
              <PostPin
                tag={p.tags[0] ?? "other"}
                tone={tone}
                selected={selectedId === p.id}
                count={p.portions_left}
                label={`${p.title}, ${p.portions_left} ${p.portions_left === 1 ? "portion" : "portions"} left`}
                onClick={() => onSelect(p.id, "post")}
              />
            </span>
          </Marker>
        );
      })}

      {user ? (
        <Marker latitude={user.lat} longitude={user.lng} anchor="center">
          <UserDot />
        </Marker>
      ) : null}
    </Map>
  );
});

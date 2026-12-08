"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import "@/lib/map/worker";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import Map, { NavigationControl, type MapRef } from "react-map-gl/maplibre";
import type { StyleSpecification } from "maplibre-gl";
import { loadFridgeMapStyle } from "@/lib/map/style";
import { DEFAULT_CENTER, type LatLng } from "@/lib/geo";
import { PinSticker } from "@/components/stickers/stickers";
import { cn } from "@/lib/utils/cn";

export type LocationPickerHandle = { flyTo: (p: LatLng, zoom?: number) => void };

/** Approximate posts move the public pin up to ~350 m; this circle shows that. */
const APPROX_RADIUS_M = 350;

function metersPerPixel(lat: number, zoom: number) {
  return (40_075_016.686 * Math.cos((lat * Math.PI) / 180)) / (512 * 2 ** zoom);
}

/**
 * Move the map to put the pin on the pickup spot. The pin stays in the middle;
 * the map reports its centre when it stops moving.
 */
export const LocationPicker = forwardRef<
  LocationPickerHandle,
  { value: LatLng | null; approximate: boolean; onChange: (p: LatLng) => void; className?: string }
>(function LocationPicker({ value, approximate, onChange, className }, ref) {
  const mapRef = useRef<MapRef>(null);
  const [style, setStyle] = useState<StyleSpecification | null>(null);
  const [failed, setFailed] = useState(false);
  const [moving, setMoving] = useState(false);
  const [circlePx, setCirclePx] = useState(0);
  const start = useRef(value ?? DEFAULT_CENTER);

  useEffect(() => {
    let alive = true;
    loadFridgeMapStyle()
      .then((s) => alive && setStyle(s))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, []);

  useImperativeHandle(ref, () => ({
    flyTo: (p, zoom) => {
      const map = mapRef.current;
      if (!map) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      map.flyTo({ center: [p.lng, p.lat], zoom: zoom ?? Math.max(map.getZoom(), 16), duration: reduce ? 0 : 800, essential: true });
    },
  }));

  const measure = () => {
    const map = mapRef.current;
    if (!map) return;
    const c = map.getCenter();
    setCirclePx((APPROX_RADIUS_M / metersPerPixel(c.lat, map.getZoom())) * 2);
  };

  if (failed) {
    return (
      <div className={cn("grid place-items-center bg-section p-6 text-center text-sm text-ink-70", className)}>
        The map couldn&apos;t load. Search for the address above or use your location instead.
      </div>
    );
  }

  return (
    <div className={cn("relative overflow-hidden", className)}>
      {style ? (
        <Map
          ref={mapRef}
          mapStyle={style}
          initialViewState={{ latitude: start.current.lat, longitude: start.current.lng, zoom: value ? 16 : 12 }}
          style={{ width: "100%", height: "100%" }}
          minZoom={3}
          maxZoom={19}
          dragRotate={false}
          touchPitch={false}
          attributionControl={{ compact: true }}
          onLoad={measure}
          onMoveStart={() => setMoving(true)}
          onMove={measure}
          onMoveEnd={() => {
            setMoving(false);
            const c = mapRef.current?.getCenter();
            if (c) onChange({ lat: Number(c.lat.toFixed(6)), lng: Number(c.lng.toFixed(6)) });
          }}
        >
          <NavigationControl position="bottom-right" showCompass={false} />
        </Map>
      ) : (
        <div
          className="h-full w-full animate-shimmer bg-[linear-gradient(90deg,#F4F1E3_0%,#FBF8EA_50%,#F4F1E3_100%)] bg-[length:200%_100%]"
          aria-label="Loading map"
        />
      )}

      {/* Fixed centre pin (and privacy circle) drawn over the map */}
      <div className="pointer-events-none absolute inset-0 grid place-items-center" aria-hidden>
        {approximate && circlePx > 0 ? (
          <span
            className="absolute rounded-full border-2 border-dashed border-deep/50 bg-accent/20 transition-[width,height] duration-150"
            style={{ width: Math.min(circlePx, 1200), height: Math.min(circlePx, 1200) }}
          />
        ) : null}
        <span className={cn("relative -translate-y-1/2 transition-transform duration-200", moving && "-translate-y-[70%]")}>
          <PinSticker className="size-12 drop-shadow-[0_4px_6px_rgba(10,38,35,0.25)]" />
        </span>
        <span className={cn("absolute size-2 rounded-full bg-ink/40 transition-transform", moving && "scale-150")} />
      </div>
    </div>
  );
});

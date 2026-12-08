"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import "@/lib/map/worker";
import { useEffect, useState } from "react";
import Map, { Marker } from "react-map-gl/maplibre";
import type { StyleSpecification } from "maplibre-gl";
import { loadFridgeMapStyle } from "@/lib/map/style";

/** Small, still map with one pin, for detail pages. Approximate spots get a soft circle instead. */
export function MiniMap({
  lat,
  lng,
  approximate = false,
  children,
}: {
  lat: number;
  lng: number;
  approximate?: boolean;
  children?: React.ReactNode;
}) {
  const [style, setStyle] = useState<StyleSpecification | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    loadFridgeMapStyle()
      .then((s) => alive && setStyle(s))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, []);

  if (failed) {
    return <div className="grid h-full w-full place-items-center bg-section text-sm text-ink-70">Map unavailable</div>;
  }
  if (!style) {
    return <div className="h-full w-full animate-shimmer bg-[linear-gradient(90deg,#F4F1E3_0%,#FBF8EA_50%,#F4F1E3_100%)] bg-[length:200%_100%]" aria-hidden />;
  }

  return (
    <Map
      mapStyle={style}
      initialViewState={{ latitude: lat, longitude: lng, zoom: approximate ? 14 : 15 }}
      style={{ width: "100%", height: "100%" }}
      interactive={false}
      attributionControl={{ compact: true }}
    >
      <Marker latitude={lat} longitude={lng} anchor={approximate ? "center" : "bottom"}>
        {approximate ? (
          <span className="block size-28 rounded-full border-2 border-dashed border-deep/40 bg-accent/25" aria-hidden />
        ) : (
          children
        )}
      </Marker>
    </Map>
  );
}

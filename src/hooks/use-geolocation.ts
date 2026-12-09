"use client";

import { useCallback, useState } from "react";
import type { LatLng } from "@/lib/geo";

export type GeoStatus = "idle" | "locating" | "granted" | "denied" | "unavailable";

/** Ask for the user's location on demand (never automatically). */
export function useGeolocation() {
  const [status, setStatus] = useState<GeoStatus>("idle");
  const [position, setPosition] = useState<LatLng | null>(null);

  const locate = useCallback((): Promise<LatLng | null> => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setStatus("unavailable");
      return Promise.resolve(null);
    }
    setStatus("locating");
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setPosition(p);
          setStatus("granted");
          resolve(p);
        },
        (err) => {
          setStatus(err.code === err.PERMISSION_DENIED ? "denied" : "unavailable");
          resolve(null);
        },
        // High accuracy: network-only fixes on phones can be kilometres off.
        { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
      );
    });
  }, []);

  return { status, position, locate };
}

import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";
import { MapApp } from "./map-app";

export const metadata: Metadata = pageMetadata({
  title: "Free food near you in Lagos",
  description:
    "Live map of free food in Lagos and nearby: free meals, leftovers, bakery surplus, community fridges and food banks. See what's close, reserve a portion and get directions. No account needed to look.",
  path: "/map",
});

export default function MapPage() {
  return <MapApp />;
}

import type { Metadata } from "next";
import { MapApp } from "./map-app";

export const metadata: Metadata = {
  title: "Free food near you",
  description: "A live map of free food nearby. Find what's close, reserve a portion and collect it.",
};

export default function MapPage() {
  return <MapApp />;
}

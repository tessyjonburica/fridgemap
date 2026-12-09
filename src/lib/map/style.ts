import type { StyleSpecification } from "maplibre-gl";

// Free OpenStreetMap vector tiles from OpenFreeMap (no API key), recoloured
// to match FridgeMap: cream paper, soft green parks, calm blue water.
// NEXT_PUBLIC_MAP_STYLE_URL swaps it (a self-hosted copy, or a stub for offline tests).
const BASE_STYLE_URL = process.env.NEXT_PUBLIC_MAP_STYLE_URL || "https://tiles.openfreemap.org/styles/positron";

const C = {
  paper: "#FFFDF2",
  residential: "#F8F4E4",
  building: "#EFEADB",
  park: "#E2F2DA",
  wood: "#D9EED0",
  water: "#CFE6EC",
  waterLine: "#B9DAE3",
  roadMinor: "#FFFFFF",
  roadMajor: "#FFFFFF",
  roadCasing: "#E9E3CF",
  motorway: "#FCEFC7",
  motorwayCasing: "#EAD9A3",
  rail: "#DCD6C2",
  boundary: "#C9D3C9",
  label: "#4A6361",
  labelStrong: "#0A2623",
  halo: "#FFFDF2",
};

type Paint = Record<string, unknown>;

function paintFor(id: string, type: string): Paint | null {
  if (id === "background") return { "background-color": C.paper };
  if (id === "park") return { "fill-color": C.park, "fill-opacity": 1 };
  if (id === "landcover_wood") return { "fill-color": C.wood, "fill-opacity": 0.8 };
  if (id === "water") return { "fill-color": C.water };
  if (id === "waterway") return { "line-color": C.waterLine };
  if (id === "landuse_residential") return { "fill-color": C.residential, "fill-opacity": 0.7 };
  if (id === "building") return { "fill-color": C.building, "fill-outline-color": C.roadCasing };
  if (id.startsWith("highway_motorway") && id.includes("casing")) return { "line-color": C.motorwayCasing };
  if (id.startsWith("highway_motorway") || id.startsWith("tunnel_motorway_inner")) return { "line-color": C.motorway };
  if (id.includes("casing")) return { "line-color": C.roadCasing };
  if (id.startsWith("highway_major")) return { "line-color": C.roadMajor };
  if (id === "highway_minor" || id === "highway_path" || id === "road_pier") return { "line-color": C.roadMinor };
  if (id.startsWith("railway")) return { "line-color": C.rail };
  if (id.startsWith("boundary")) return { "line-color": C.boundary };
  if (type === "symbol") {
    const strong = id.startsWith("label_city") || id.startsWith("label_country") || id === "label_state";
    return {
      "text-color": strong ? C.labelStrong : C.label,
      "text-halo-color": C.halo,
      "text-halo-width": 1.4,
    };
  }
  return null;
}

let cached: Promise<StyleSpecification> | null = null;

/** Fetch the base style once and recolour it. */
export function loadFridgeMapStyle(): Promise<StyleSpecification> {
  if (!cached) {
    cached = fetch(BASE_STYLE_URL)
      .then((r) => {
        if (!r.ok) throw new Error(`Map style failed to load (${r.status})`);
        return r.json() as Promise<StyleSpecification>;
      })
      .then((style) => {
        style.layers = style.layers
          // Road shields and US-specific layers add noise; drop them.
          .filter((l) => !l.id.includes("shield"))
          .map((layer) => {
            const patch = paintFor(layer.id, layer.type);
            if (!patch) return layer;
            return { ...layer, paint: { ...(("paint" in layer && layer.paint) || {}), ...patch } } as typeof layer;
          });
        return style;
      })
      .catch((err) => {
        cached = null;
        throw err;
      });
  }
  return cached;
}

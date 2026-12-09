import type { LayerSpecification, StyleSpecification } from "maplibre-gl";

// Free OpenStreetMap vector tiles from OpenFreeMap (no API key). The "liberty"
// style is OpenFreeMap's detailed one: every street with its name, buildings,
// one-way arrows, bridges, and landmark icons (markets, schools, hospitals,
// churches, mosques, banks, fuel, bus stops). We recolour it to FridgeMap's
// palette (cream paper, soft green parks, calm blue water, warm roads) and add
// house numbers when zoomed right in.
// NEXT_PUBLIC_MAP_STYLE_URL swaps it (a self-hosted copy, or a stub for offline tests).
const BASE_STYLE_URL = process.env.NEXT_PUBLIC_MAP_STYLE_URL || "https://tiles.openfreemap.org/styles/liberty";

const C = {
  paper: "#FFFDF2",
  residential: "#F7F2E1",
  building: "#ECE5D2",
  buildingLine: "#DCD2B8",
  park: "#DDF0D4",
  grass: "#E6F4DE",
  wood: "#D3EAC8",
  pitch: "#D8EDCD",
  cemetery: "#E2EADB",
  hospital: "#FBE5E3",
  school: "#F8F0D3",
  sand: "#F5EDD3",
  aeroway: "#ECE8DB",
  water: "#C9E3EC",
  waterLine: "#AFD3E0",
  waterLabel: "#3D6E80",
  roadMinor: "#FFFFFF",
  roadMinorCasing: "#E4DCC4",
  roadSecondary: "#FFF6D9",
  roadSecondaryCasing: "#E5D49F",
  roadPrimary: "#FDE6A3",
  roadPrimaryCasing: "#DEC06B",
  motorway: "#F9CF7E",
  motorwayCasing: "#D6A84F",
  path: "#C9BE9C",
  rail: "#CCC4AC",
  boundary: "#B9C7BC",
  label: "#4A6361",
  roadLabel: "#3B524F",
  poiLabel: "#4F5F5D",
  labelStrong: "#0A2623",
  halo: "#FFFDF2",
};

type Paint = Record<string, unknown>;

function roadPaint(id: string): Paint | null {
  const casing = id.includes("casing");
  const pick = (fill: string, edge: string) => ({ "line-color": casing ? edge : fill });
  if (id.includes("rail")) return casing ? null : { "line-color": C.rail };
  if (id.includes("path_pedestrian")) return casing ? { "line-color": C.roadMinorCasing } : { "line-color": C.path };
  if (id.includes("motorway")) return pick(C.motorway, C.motorwayCasing);
  if (id.includes("trunk_primary")) return pick(C.roadPrimary, C.roadPrimaryCasing);
  if (id.includes("secondary_tertiary")) return pick(C.roadSecondary, C.roadSecondaryCasing);
  if (/(minor|street|service_track|link)/.test(id)) return pick(C.roadMinor, C.roadMinorCasing);
  return null;
}

function paintFor(id: string, type: string): Paint | null {
  if (id === "background") return { "background-color": C.paper };
  if (id === "park") return { "fill-color": C.park, "fill-opacity": 1, "fill-outline-color": C.park };
  if (id === "park_outline") return { "line-color": "#C6E2BA" };
  if (id === "landcover_wood") return { "fill-color": C.wood, "fill-opacity": 0.8 };
  if (id === "landcover_grass") return { "fill-color": C.grass, "fill-opacity": 0.9 };
  if (id === "landcover_sand") return { "fill-color": C.sand };
  if (id === "landuse_residential") return { "fill-color": C.residential, "fill-opacity": 0.8 };
  if (id === "landuse_pitch" || id === "landuse_track") return { "fill-color": C.pitch };
  if (id === "landuse_cemetery") return { "fill-color": C.cemetery };
  if (id === "landuse_hospital") return { "fill-color": C.hospital };
  if (id === "landuse_school") return { "fill-color": C.school };
  if (id === "aeroway_fill") return { "fill-color": C.aeroway };
  if (id === "water") return { "fill-color": C.water };
  if (id.startsWith("waterway") && type === "line") return { "line-color": C.waterLine };
  if (id === "building") return { "fill-color": C.building, "fill-outline-color": C.buildingLine };
  if (type === "line" && /^(road|bridge|tunnel)_/.test(id)) return roadPaint(id);
  if (id.startsWith("boundary")) return { "line-color": C.boundary };
  if (type === "symbol") {
    if (id.includes("one_way")) return null;
    const halo = { "text-halo-color": C.halo, "text-halo-width": 1.5, "text-halo-blur": 0.5 };
    if (id.startsWith("water")) return { "text-color": C.waterLabel, ...halo };
    if (id.startsWith("highway-name")) return { "text-color": C.roadLabel, ...halo };
    if (id.startsWith("poi") || id === "airport") return { "text-color": C.poiLabel, ...halo };
    const strong = id.startsWith("label_city") || id.startsWith("label_country") || id === "label_state";
    return { "text-color": strong ? C.labelStrong : C.label, ...halo };
  }
  return null;
}

/** House numbers when zoomed right in, so a pickup at "No. 12" is easy to find. */
function houseNumbers(style: StyleSpecification): LayerSpecification | null {
  const source = Object.entries(style.sources).find(([, s]) => s.type === "vector")?.[0];
  if (!source || !style.glyphs) return null;
  return {
    id: "fm_housenumber",
    type: "symbol",
    source,
    "source-layer": "housenumber",
    minzoom: 17,
    layout: {
      "text-field": ["get", "housenumber"],
      "text-font": ["Noto Sans Regular"],
      "text-size": 10,
    },
    paint: { "text-color": "#8A8068", "text-halo-color": C.halo, "text-halo-width": 1 },
  };
}

export function recolourStyle(style: StyleSpecification): StyleSpecification {
  const layers: LayerSpecification[] = [];
  for (const layer of style.layers) {
    // Road shields are US-centric noise. The map never tilts, so 3D buildings
    // only cost battery: draw buildings flat at every zoom instead.
    if (layer.id.includes("shield") || layer.id === "building-3d") continue;
    let next = layer;
    if (layer.id === "building" && "maxzoom" in layer) {
      const { maxzoom: _drop, ...rest } = layer; // eslint-disable-line @typescript-eslint/no-unused-vars
      next = rest as LayerSpecification;
    }
    const patch = paintFor(layer.id, layer.type);
    if (patch) next = { ...next, paint: { ...(("paint" in next && next.paint) || {}), ...patch } } as LayerSpecification;
    layers.push(next);
  }
  const hn = houseNumbers(style);
  if (hn) {
    // Under the road names, so names win when space is tight.
    const at = layers.findIndex((l) => l.id.startsWith("highway-name"));
    layers.splice(at === -1 ? layers.length : at, 0, hn);
  }
  return { ...style, layers };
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
      .then(recolourStyle)
      .catch((err) => {
        cached = null;
        throw err;
      });
  }
  return cached;
}

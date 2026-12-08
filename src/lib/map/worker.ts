import { setWorkerUrl } from "maplibre-gl";

// MapLibre looks for its worker next to its own file, which the bundler moves,
// so no tiles ever load. Point it at the worker file the bundler emits instead.
// Import this module before creating any map.
setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);

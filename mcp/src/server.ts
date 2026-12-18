import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { FridgeMapClient, FridgeMapError, LAGOS, type NearbyPost, type NearbySpot } from "./fridgemap.js";

export const FOOD_TAGS = [
  "rice",
  "bread",
  "cooked_meal",
  "soup_stew",
  "pastries",
  "snacks",
  "fruit",
  "vegetables",
  "drinks",
  "groceries",
  "baby_food",
  "other",
] as const;

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true };

const whereShape = {
  place: z
    .string()
    .min(2)
    .max(120)
    .optional()
    .describe('A place in or near Lagos, e.g. "Yaba", "UNILAG" or "Lekki Phase 1". Used when lat/lng are not given.'),
  lat: z.number().min(-90).max(90).optional().describe("Latitude of the searcher."),
  lng: z.number().min(-180).max(180).optional().describe("Longitude of the searcher."),
  radius_km: z.number().min(0.1).max(50).default(5).describe("Search radius in kilometres (0.1 to 50)."),
};

type Where = { place?: string; lat?: number; lng?: number };

function text(t: string) {
  return { content: [{ type: "text" as const, text: t }] };
}

function fail(t: string) {
  return { content: [{ type: "text" as const, text: t }], isError: true };
}

function km(m: number): string {
  return m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`;
}

function untilText(iso: string, now: Date): string {
  const mins = Math.round((new Date(iso).getTime() - now.getTime()) / 60000);
  if (mins <= 0) return "pickup window has ended";
  if (mins < 60) return `${mins} min left to collect`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h} h ${m} min left to collect`;
}

export function createServer(client: FridgeMapClient, now: () => Date = () => new Date()): McpServer {
  const server = new McpServer({ name: "fridgemap", version: "0.1.0" });

  async function resolve(where: Where): Promise<{ lat: number; lng: number; label: string } | string> {
    if (where.lat !== undefined && where.lng !== undefined) {
      return { lat: where.lat, lng: where.lng, label: `${where.lat.toFixed(4)}, ${where.lng.toFixed(4)}` };
    }
    if (where.place) {
      const place = await client.geocode(where.place);
      if (!place) return `I couldn't find "${where.place}". Try a nearby area name or give lat/lng.`;
      return { lat: place.lat, lng: place.lng, label: place.name };
    }
    return { ...LAGOS, label: "central Lagos (no place given)" };
  }

  function describePost(p: NearbyPost, i: number, at: Date): string {
    const lines = [
      `${i + 1}. ${p.title}${p.is_demo ? " [demo listing]" : ""}`,
      `   ${p.portions_left} of ${p.portions_total} portions left · ${km(p.distance_m)} away${p.area_label ? ` · ${p.area_label}` : ""}`,
      `   ${untilText(p.ends_at, at)} · tags: ${p.tags.join(", ") || "none"}`,
      `   ${p.location_mode === "approximate" ? "Approximate pin: exact address shown only after reserving. " : ""}Reserve: ${client.postUrl(p.id)}`,
      `   id: ${p.id}`,
    ];
    return lines.join("\n");
  }

  function describeSpot(s: NearbySpot, i: number): string {
    return [
      `${i + 1}. ${s.name} (${s.kind})${s.is_demo ? " [demo listing]" : ""}`,
      `   ${km(s.distance_m)} away${s.area_label ? ` · ${s.area_label}` : ""}${s.address ? ` · ${s.address}` : ""}`,
      `   ${s.hours_text ?? "Hours not listed"} · last stocked: ${s.last_stocked_at ? new Date(s.last_stocked_at).toUTCString() : "no updates yet"}`,
      `   Details: ${client.spotUrl(s.id)}`,
    ].join("\n");
  }

  server.registerTool(
    "find_food_nearby",
    {
      title: "Find free food nearby",
      description:
        "Lists free food currently shared on FridgeMap near a place in Lagos, nearest first: party leftovers, end-of-day bread, restocked community fridges. Each result has portions left, distance, time left to collect and a link where the person can reserve. Exact addresses are never returned; FridgeMap reveals them only to people who reserve.",
      inputSchema: {
        ...whereShape,
        tags: z.array(z.enum(FOOD_TAGS)).max(12).optional().describe("Only show food with any of these tags."),
        limit: z.number().int().min(1).max(20).default(10).describe("Maximum results (1 to 20)."),
      },
      annotations: READ_ONLY,
    },
    async ({ place, lat, lng, radius_km, tags, limit }) => {
      try {
        const where = await resolve({ place, lat, lng });
        if (typeof where === "string") return fail(where);
        const posts = await client.nearbyPosts({ lat: where.lat, lng: where.lng, radiusM: radius_km * 1000, tags, limit });
        const at = now();
        const live = posts.filter((p) => p.portions_left > 0);
        if (live.length === 0) {
          return text(`No free food is being shared within ${radius_km} km of ${where.label} right now. Try a larger radius, or check community fridges.`);
        }
        const head = `Free food within ${radius_km} km of ${where.label} (${live.length} found, nearest first):`;
        return text([head, ...live.map((p, i) => describePost(p, i, at))].join("\n\n"));
      } catch (e) {
        return fail(e instanceof FridgeMapError ? e.message : "FridgeMap could not be reached. Try again shortly.");
      }
    },
  );

  server.registerTool(
    "get_food_post",
    {
      title: "Get one food post",
      description:
        "Gets the details of one FridgeMap post by its id: what the food is, portions left, the pickup window, its area and the link to reserve. Hidden or removed posts are not returned.",
      inputSchema: { id: z.string().uuid().describe("The post id, from find_food_nearby.") },
      annotations: READ_ONLY,
    },
    async ({ id }) => {
      try {
        const p = await client.getPost(id);
        if (!p) return fail("That post doesn't exist or is no longer visible.");
        const at = now();
        const open = p.status === "active" && new Date(p.ends_at) > at && p.portions_left > 0;
        return text(
          [
            `${p.title}${p.is_demo ? " [demo listing]" : ""}`,
            `Status: ${open ? "available" : p.status === "all_gone" || p.portions_left === 0 ? "all gone" : "no longer available"}`,
            `Portions: ${p.portions_left} of ${p.portions_total} left`,
            `Pickup: ${new Date(p.starts_at).toUTCString()} to ${new Date(p.ends_at).toUTCString()} (${untilText(p.ends_at, at)})`,
            `Area: ${p.area_label ?? "not given"}${p.spot ? ` · at ${p.spot.name}` : ""}`,
            `Tags: ${p.tags.join(", ") || "none"}`,
            p.note ? `Note from the giver: ${p.note}` : null,
            p.location_mode === "approximate" ? "The exact address is shown only to people who reserve." : null,
            `Reserve or get directions: ${client.postUrl(p.id)}`,
          ]
            .filter(Boolean)
            .join("\n"),
        );
      } catch (e) {
        return fail(e instanceof FridgeMapError ? e.message : "FridgeMap could not be reached. Try again shortly.");
      }
    },
  );

  server.registerTool(
    "list_community_fridges",
    {
      title: "List community fridges and food banks",
      description:
        "Lists approved community fridges and food banks near a place in Lagos, nearest first, with opening hours and when each was last stocked.",
      inputSchema: {
        ...whereShape,
        limit: z.number().int().min(1).max(20).default(10).describe("Maximum results (1 to 20)."),
      },
      annotations: READ_ONLY,
    },
    async ({ place, lat, lng, radius_km, limit }) => {
      try {
        const where = await resolve({ place, lat, lng });
        if (typeof where === "string") return fail(where);
        const spots = await client.nearbySpots({ lat: where.lat, lng: where.lng, radiusM: radius_km * 1000, limit });
        if (spots.length === 0) return text(`No community fridges or food banks within ${radius_km} km of ${where.label}.`);
        const head = `Community fridges and food banks within ${radius_km} km of ${where.label}:`;
        return text([head, ...spots.map(describeSpot)].join("\n\n"));
      } catch (e) {
        return fail(e instanceof FridgeMapError ? e.message : "FridgeMap could not be reached. Try again shortly.");
      }
    },
  );

  server.registerTool(
    "fridgemap_impact",
    {
      title: "FridgeMap impact numbers",
      description: "Platform-wide FridgeMap totals: posts shared, portions collected, community spots and food available right now.",
      inputSchema: {},
      annotations: READ_ONLY,
    },
    async () => {
      try {
        const s = await client.impactStats();
        return text(
          `FridgeMap so far: ${s.posts_total} food posts shared, ${s.portions_shared} portions collected, ${s.spots_total} community spots. Live right now: ${s.active_now} posts.`,
        );
      } catch (e) {
        return fail(e instanceof FridgeMapError ? e.message : "FridgeMap could not be reached. Try again shortly.");
      }
    },
  );

  return server;
}

import { describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { FridgeMapClient } from "../src/fridgemap.js";
import { createServer } from "../src/server.js";

const NOW = new Date("2026-12-18T02:00:00Z");

// Shapes copied from real responses of FridgeMap's public API (demo listings).
const POSTS = [
  {
    id: "b3c9bf5a-eb20-49de-b14c-bcf51ea7d93a",
    kind: "drop",
    spot_id: null,
    title: "Jollof rice & chicken from a birthday party",
    tags: ["rice", "cooked_meal"],
    note: null,
    photo_path: null,
    portions_total: 30,
    portions_left: 28,
    lat: 6.508,
    lng: 3.36,
    area_label: "Yaba",
    location_mode: "exact",
    starts_at: "2026-12-18T01:52:13Z",
    ends_at: "2026-12-18T06:02:30Z",
    created_at: "2026-12-08T17:41:58Z",
    is_demo: true,
    distance_m: 2792.68,
  },
  {
    id: "c0ffee00-0000-4000-8000-000000000001",
    kind: "drop",
    spot_id: null,
    title: "Already collected bread",
    tags: ["bread"],
    note: null,
    photo_path: null,
    portions_total: 5,
    portions_left: 0,
    lat: 6.51,
    lng: 3.37,
    area_label: "Yaba",
    location_mode: "approximate",
    starts_at: "2026-12-18T01:00:00Z",
    ends_at: "2026-12-18T05:00:00Z",
    created_at: "2026-12-18T01:00:00Z",
    is_demo: false,
    distance_m: 3000,
  },
];

const SPOTS = [
  {
    id: "a951e514-d442-4581-a45b-44d85260e5ba",
    name: "Demo: Yaba Community Fridge",
    description: "A shared fridge anyone can stock or take from.",
    kind: "fridge",
    lat: 6.5095,
    lng: 3.3711,
    address: "Near Yaba bus stop",
    area_label: "Yaba",
    hours_text: "Open 24 hours",
    is_demo: true,
    last_stocked_at: null,
    distance_m: 1875.58,
  },
];

type Call = { url: string; body: unknown };

function fakeFetch(calls: Call[]) {
  return (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({ url, body });
    const json = (data: unknown) => new Response(JSON.stringify(data), { status: 200 });
    if (url.includes("photon.komoot.io")) {
      return json({ features: [{ geometry: { coordinates: [3.3792, 6.5158] }, properties: { name: "Yaba", city: "Lagos", state: "Lagos" } }] });
    }
    if (url.endsWith("/rpc/nearby_posts")) return json(POSTS);
    if (url.endsWith("/rpc/nearby_spots")) return json(SPOTS);
    if (url.endsWith("/rpc/impact_stats")) return json([{ posts_total: 12, portions_shared: 140, spots_total: 3, active_now: 4 }]);
    if (url.includes("/rest/v1/posts?")) {
      return url.includes("b3c9bf5a") ? json([{ ...POSTS[0], status: "active", spot: null }]) : json([]);
    }
    return new Response("not found", { status: 404 });
  }) as typeof fetch;
}

async function connect(calls: Call[]) {
  const fm = new FridgeMapClient({
    supabaseUrl: "https://example.supabase.co",
    publishableKey: "sb_publishable_test",
    siteUrl: "https://fridgemap-green.vercel.app",
    fetch: fakeFetch(calls),
  });
  const server = createServer(fm, () => NOW);
  const [a, b] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "test", version: "1.0.0" });
  await Promise.all([server.connect(a), client.connect(b)]);
  return client;
}

function textOf(r: unknown): string {
  return (r as { content: { text: string }[] }).content.map((c) => c.text).join("\n");
}

describe("FridgeMap MCP server", () => {
  it("lists exactly the four read-only tools", async () => {
    const client = await connect([]);
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual(
      ["find_food_nearby", "fridgemap_impact", "get_food_post", "list_community_fridges"].sort(),
    );
    for (const t of tools) expect(t.annotations?.readOnlyHint).toBe(true);
  });

  it("finds food near a named place, geocoding it and converting km to metres", async () => {
    const calls: Call[] = [];
    const client = await connect(calls);
    const r = await client.callTool({ name: "find_food_nearby", arguments: { place: "Yaba", radius_km: 3, tags: ["rice"] } });
    const out = textOf(r);
    expect(out).toContain("Jollof rice & chicken");
    expect(out).toContain("28 of 30 portions left");
    expect(out).toContain("2.8 km away");
    expect(out).toContain("4 h 3 min left to collect");
    expect(out).toContain("https://fridgemap-green.vercel.app/p/b3c9bf5a-eb20-49de-b14c-bcf51ea7d93a");
    expect(out).toContain("[demo listing]");
    const rpc = calls.find((c) => c.url.endsWith("/rpc/nearby_posts"));
    expect(rpc?.body).toEqual({ p_lat: 6.5158, p_lng: 3.3792, p_radius_m: 3000, p_tags: ["rice"], p_limit: 10 });
  });

  it("leaves out posts with no portions left and never returns coordinates", async () => {
    const client = await connect([]);
    const out = textOf(await client.callTool({ name: "find_food_nearby", arguments: { lat: 6.52, lng: 3.38 } }));
    expect(out).not.toContain("Already collected bread");
    expect(out).not.toContain("6.508");
  });

  it("rejects food tags FridgeMap doesn't use", async () => {
    const client = await connect([]);
    const r = await client.callTool({ name: "find_food_nearby", arguments: { tags: ["pizza"] } });
    expect(r.isError).toBe(true);
  });

  it("gets one post and reports when a post is missing", async () => {
    const client = await connect([]);
    const ok = textOf(await client.callTool({ name: "get_food_post", arguments: { id: "b3c9bf5a-eb20-49de-b14c-bcf51ea7d93a" } }));
    expect(ok).toContain("Status: available");
    const missing = await client.callTool({ name: "get_food_post", arguments: { id: "11111111-1111-4111-8111-111111111111" } });
    expect(missing.isError).toBe(true);
  });

  it("lists community fridges with hours and links", async () => {
    const client = await connect([]);
    const out = textOf(await client.callTool({ name: "list_community_fridges", arguments: { lat: 6.52, lng: 3.38 } }));
    expect(out).toContain("Demo: Yaba Community Fridge (fridge)");
    expect(out).toContain("Open 24 hours");
    expect(out).toContain("/s/a951e514-d442-4581-a45b-44d85260e5ba");
  });

  it("reports impact numbers", async () => {
    const client = await connect([]);
    const out = textOf(await client.callTool({ name: "fridgemap_impact", arguments: {} }));
    expect(out).toContain("12 food posts shared, 140 portions collected");
  });
});

// A small stand-in for the Supabase API, so the Playwright tests run without
// network access or a real project. It covers what FridgeMap calls: auth
// (magic link via token_hash, user), PostgREST reads with the filters the app
// uses, the RPC functions, Storage uploads and a Realtime socket that accepts
// joins. State lives in memory; POST /__reset puts the fixtures back.
//
// Run: node tests/e2e/mock/supabase.mjs   (listens on MOCK_SUPABASE_PORT or 54321)

import { createServer } from "node:http";
import { createHmac, randomUUID } from "node:crypto";
import { WebSocketServer } from "ws";

const PORT = Number(process.env.MOCK_SUPABASE_PORT ?? 54321);
const JWT_SECRET = "fridgemap-mock-secret";

export const GIVER_ID = "00000000-0000-4000-8000-00000000a001";
export const FINDER_EMAIL = "finder@example.com";
export const GIVER_EMAIL = "giver@example.com";

const CENTER = { lat: 6.5244, lng: 3.3792 };

function iso(msFromNow) {
  return new Date(Date.now() + msFromNow).toISOString();
}

function fixtures() {
  const spots = [
    {
      id: "5a000000-0000-4000-8000-000000000001",
      name: "Yaba Community Fridge",
      description: "A fridge outside the library. Take what you need.",
      kind: "fridge",
      lat: CENTER.lat + 0.004,
      lng: CENTER.lng - 0.003,
      address: "12 Herbert Macaulay Way",
      area_label: "Yaba",
      hours_text: "Every day, 7am to 9pm",
      status: "approved",
      suggested_by: null,
      is_demo: false,
      created_at: iso(-86400_000 * 10),
    },
  ];
  const posts = [
    {
      id: "9a000000-0000-4000-8000-000000000001",
      author_id: GIVER_ID,
      kind: "drop",
      spot_id: null,
      title: "Jollof rice and chicken",
      tags: ["rice", "cooked_meal"],
      note: "Left over from a birthday party. Still warm.",
      photo_path: null,
      portions_total: 8,
      portions_left: 6,
      lat: CENTER.lat + 0.002,
      lng: CENTER.lng + 0.002,
      area_label: "Ebute Metta",
      location_mode: "approximate",
      starts_at: iso(-30 * 60_000),
      ends_at: iso(3 * 3600_000),
      status: "active",
      is_demo: false,
      created_at: iso(-30 * 60_000),
    },
    {
      id: "9a000000-0000-4000-8000-000000000002",
      author_id: GIVER_ID,
      kind: "drop",
      spot_id: null,
      title: "Fresh bread loaves",
      tags: ["bread"],
      note: null,
      photo_path: null,
      portions_total: 12,
      portions_left: 12,
      lat: CENTER.lat - 0.003,
      lng: CENTER.lng + 0.001,
      area_label: "Surulere",
      location_mode: "exact",
      starts_at: iso(-10 * 60_000),
      ends_at: iso(2 * 3600_000),
      status: "active",
      is_demo: false,
      created_at: iso(-10 * 60_000),
    },
    {
      // An example post, far from the test area so it never shows in the nearby list.
      id: "9a000000-0000-4000-8000-0000000000de",
      author_id: null,
      kind: "drop",
      spot_id: null,
      title: "Rice and stew from a naming ceremony",
      tags: ["rice"],
      note: null,
      photo_path: null,
      portions_total: 10,
      portions_left: 10,
      lat: CENTER.lat + 1,
      lng: CENTER.lng + 1,
      area_label: "Ikeja",
      location_mode: "exact",
      starts_at: iso(-10 * 60_000),
      ends_at: iso(2 * 3600_000),
      status: "active",
      is_demo: true,
      created_at: iso(-10 * 60_000),
    },
  ];
  const postPrivate = {
    "9a000000-0000-4000-8000-000000000001": {
      address: "7 Borno Way, Ebute Metta",
      lat: CENTER.lat + 0.0021,
      lng: CENTER.lng + 0.0018,
      pickup_instructions: "Ring the bell at the blue gate.",
    },
    "9a000000-0000-4000-8000-000000000002": {
      address: "3 Bode Thomas St, Surulere",
      lat: CENTER.lat - 0.003,
      lng: CENTER.lng + 0.001,
      pickup_instructions: "Ask at the bakery counter.",
    },
  };
  return { spots, posts, postPrivate, reservations: [], reports: [], users: new Map(), uploads: new Map() };
}

let db = fixtures();
// POST /__routing-down {"down": true} makes every routing stand-in fail, like a real outage.
let routingDown = false;

/** A believable street route for the routing stand-ins: along one road, then the cross street. */
function mockRoute(path) {
  const m = path.match(/(-?[\d.]+),(-?[\d.]+);(-?[\d.]+),(-?[\d.]+)$/);
  if (!m) return null;
  const [lng1, lat1, lng2, lat2] = m.slice(1).map(Number);
  const coordinates = [
    [lng1, lat1],
    [lng1 + (lng2 - lng1) * 0.1, lat1 + (lat2 - lat1) * 0.45],
    [lng1 + (lng2 - lng1) * 0.15, lat1 + (lat2 - lat1) * 0.8],
    [lng1 + (lng2 - lng1) * 0.6, lat1 + (lat2 - lat1) * 0.85],
    [lng2, lat2],
  ];
  const toM = (a, b) => Math.hypot((b[0] - a[0]) * 110_400, (b[1] - a[1]) * 110_540);
  let distance = 0;
  for (let i = 1; i < coordinates.length; i++) distance += toM(coordinates[i - 1], coordinates[i]);
  const speed = path.includes("routed-car") || path.startsWith("/__osrm-demo") ? 8 : 1.3;
  return { code: "Ok", routes: [{ distance, duration: distance / speed, geometry: { type: "LineString", coordinates } }] };
}

// ---------- helpers ----------

const b64url = (buf) => Buffer.from(buf).toString("base64url");

function signJwt(payload) {
  const header = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = b64url(JSON.stringify(payload));
  const sig = createHmac("sha256", JWT_SECRET).update(`${header}.${body}`).digest("base64url");
  return `${header}.${body}.${sig}`;
}

function userFor(email) {
  const known = [...db.users.values()].find((u) => u.email === email);
  if (known) return known;
  const id = email === GIVER_EMAIL ? GIVER_ID : randomUUID();
  const user = {
    id,
    aud: "authenticated",
    role: "authenticated",
    email,
    email_confirmed_at: iso(0),
    app_metadata: { provider: "email", providers: ["email"] },
    user_metadata: {},
    created_at: iso(0),
    updated_at: iso(0),
  };
  db.users.set(id, user);
  return user;
}

function sessionFor(user) {
  const now = Math.floor(Date.now() / 1000);
  const access_token = signJwt({
    sub: user.id,
    aud: "authenticated",
    role: "authenticated",
    email: user.email,
    iat: now,
    exp: now + 3600,
    session_id: randomUUID(),
    is_anonymous: false,
  });
  return {
    access_token,
    token_type: "bearer",
    expires_in: 3600,
    expires_at: now + 3600,
    refresh_token: `refresh-${user.id}`,
    user,
  };
}

function currentUser(req) {
  const auth = req.headers.authorization ?? "";
  const token = auth.replace(/^Bearer\s+/i, "");
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString());
    if (!payload.sub || payload.role !== "authenticated") return null;
    return db.users.get(payload.sub) ?? null;
  } catch {
    return null;
  }
}

function readBody(req) {
  return new Promise((resolve) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks)));
  });
}

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "*",
  "access-control-allow-methods": "GET,POST,PATCH,DELETE,PUT,OPTIONS",
  "access-control-expose-headers": "content-range, x-supabase-api-version",
};

function send(res, status, body, headers = {}) {
  res.writeHead(status, { "content-type": "application/json", ...CORS, ...headers });
  res.end(body === undefined ? "" : JSON.stringify(body));
}

function pgError(res, message, status = 400) {
  send(res, status, { code: "P0001", message, details: null, hint: null });
}

function distanceM(a, b) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

const isLive = (p) => p.status === "active" && new Date(p.ends_at) > new Date();

// ---------- PostgREST-ish reads ----------

function parseValue(raw) {
  if (raw === "null") return null;
  if (raw === "true") return true;
  if (raw === "false") return false;
  return raw;
}

function applyFilters(rows, params) {
  let out = rows;
  for (const [key, value] of params) {
    if (["select", "order", "limit", "offset"].includes(key)) continue;
    const m = value.match(/^(eq|neq|in|is|gt|lt|gte|lte)\.(.*)$/);
    if (!m) continue;
    const [, op, arg] = m;
    out = out.filter((r) => {
      const v = r[key];
      switch (op) {
        case "eq":
        case "is":
          return String(v) === String(parseValue(arg)) || v === parseValue(arg);
        case "neq":
          return String(v) !== arg;
        case "in":
          return arg.replace(/^\(|\)$/g, "").split(",").map((s) => s.replace(/^"|"$/g, "")).includes(String(v));
        case "gt":
          return v > arg;
        case "lt":
          return v < arg;
        case "gte":
          return v >= arg;
        case "lte":
          return v <= arg;
        default:
          return true;
      }
    });
  }
  const order = params.get("order");
  if (order) {
    const [col, dir] = order.split(".");
    out = [...out].sort((a, b) => (a[col] < b[col] ? -1 : a[col] > b[col] ? 1 : 0) * (dir === "desc" ? -1 : 1));
  }
  const limit = params.get("limit");
  if (limit) out = out.slice(0, Number(limit));
  return out;
}

function embed(table, row, select) {
  const copy = { ...row };
  if (table === "posts" && /spot:spots/.test(select)) {
    const s = db.spots.find((x) => x.id === row.spot_id);
    copy.spot = s ? { id: s.id, name: s.name, kind: s.kind, area_label: s.area_label } : null;
  }
  if (table === "reservations" && /post:posts/.test(select)) {
    copy.post = db.posts.find((p) => p.id === row.post_id) ?? null;
  }
  return copy;
}

function readTable(req, res, table, params) {
  const user = currentUser(req);
  let rows;
  switch (table) {
    case "posts":
      // RLS: hidden posts only for their author.
      rows = db.posts.filter((p) => p.status !== "hidden" || p.author_id === user?.id);
      break;
    case "spots":
      rows = db.spots.filter((s) => s.status === "approved" || s.suggested_by === user?.id);
      break;
    case "reservations":
      rows = db.reservations.filter((r) => r.user_id === user?.id);
      break;
    case "reports":
      rows = db.reports.filter((r) => r.reporter_id === user?.id);
      break;
    default:
      return send(res, 404, { message: `relation ${table} does not exist` });
  }
  const select = params.get("select") ?? "*";
  const filtered = applyFilters(rows, params).map((r) => embed(table, r, select));
  const single = (req.headers.accept ?? "").includes("vnd.pgrst.object");
  if (single) {
    if (filtered.length !== 1) return send(res, 406, { code: "PGRST116", message: "JSON object requested, multiple (or no) rows returned" });
    return send(res, 200, filtered[0]);
  }
  send(res, 200, filtered, { "content-range": `0-${Math.max(filtered.length - 1, 0)}/*` });
}

// ---------- RPC ----------

function postToNearby(p, from) {
  return {
    id: p.id,
    kind: p.kind,
    spot_id: p.spot_id,
    title: p.title,
    tags: p.tags,
    note: p.note,
    photo_path: p.photo_path,
    portions_total: p.portions_total,
    portions_left: p.portions_left,
    lat: p.lat,
    lng: p.lng,
    area_label: p.area_label,
    location_mode: p.location_mode,
    starts_at: p.starts_at,
    ends_at: p.ends_at,
    is_demo: p.is_demo,
    created_at: p.created_at,
    distance_m: distanceM(from, p),
  };
}

function rpc(req, res, fn, args) {
  const user = currentUser(req);
  const needUser = () => {
    if (!user) {
      pgError(res, "not_authenticated", 401);
      return false;
    }
    return true;
  };

  switch (fn) {
    case "nearby_posts": {
      const from = { lat: args.p_lat, lng: args.p_lng };
      const rows = db.posts
        .filter(isLive)
        .filter((p) => !args.p_tags || p.tags.some((t) => args.p_tags.includes(t)))
        .map((p) => postToNearby(p, from))
        .filter((p) => p.distance_m <= (args.p_radius_m ?? 5000))
        .sort((a, b) => a.distance_m - b.distance_m);
      return send(res, 200, rows);
    }
    case "nearby_spots": {
      const from = { lat: args.p_lat, lng: args.p_lng };
      const rows = db.spots
        .filter((s) => s.status === "approved")
        .map((s) => ({
          ...s,
          distance_m: distanceM(from, s),
          last_stocked_at: db.posts.filter((p) => p.spot_id === s.id).map((p) => p.created_at).sort().at(-1) ?? null,
        }))
        .filter((s) => s.distance_m <= (args.p_radius_m ?? 5000));
      return send(res, 200, rows);
    }
    case "impact_stats":
      return send(res, 200, [
        {
          posts_total: db.posts.length,
          portions_shared: db.reservations.reduce((n, r) => n + (r.status !== "cancelled" ? r.portions : 0), 0),
          spots_total: db.spots.filter((s) => s.status === "approved").length,
          active_now: db.posts.filter(isLive).length,
        },
      ]);
    case "my_account_status": {
      if (!needUser()) return;
      const since = Date.now() - 86400_000;
      const mine = db.posts.filter((p) => p.author_id === user.id && new Date(p.created_at).getTime() > since);
      return send(res, 200, [
        { is_blocked: false, is_admin: false, posts_last_24h: mine.length, daily_limit: 5, next_post_at: null },
      ]);
    }
    case "is_admin":
      return send(res, 200, false);
    case "reserve_portions": {
      if (!needUser()) return;
      const post = db.posts.find((p) => p.id === args.p_post_id);
      const n = args.p_portions ?? 1;
      if (!post) return pgError(res, "not_found");
      if (post.is_demo) return pgError(res, "demo_post");
      if (!isLive(post)) return pgError(res, "post_not_active");
      if (post.author_id === user.id) return pgError(res, "own_post");
      if (n < 1 || n > 4) return pgError(res, "invalid_portions");
      if (db.reservations.some((r) => r.post_id === post.id && r.user_id === user.id && r.status === "active"))
        return pgError(res, "already_reserved");
      if (post.portions_left < n) return pgError(res, "not_enough_portions");
      post.portions_left -= n;
      const r = {
        id: randomUUID(),
        post_id: post.id,
        user_id: user.id,
        portions: n,
        status: "active",
        created_at: iso(0),
        updated_at: iso(0),
      };
      db.reservations.push(r);
      broadcast(post);
      return send(res, 200, r);
    }
    case "cancel_reservation": {
      if (!needUser()) return;
      const r = db.reservations.find((x) => x.post_id === args.p_post_id && x.user_id === user.id && x.status === "active");
      if (!r) return pgError(res, "not_found");
      r.status = "cancelled";
      const post = db.posts.find((p) => p.id === r.post_id);
      if (post) {
        post.portions_left += r.portions;
        broadcast(post);
      }
      return send(res, 200, r);
    }
    case "get_pickup_details": {
      const post = db.posts.find((p) => p.id === args.p_post_id);
      if (!post) return send(res, 200, []);
      const allowed =
        user && (post.author_id === user.id || db.reservations.some((r) => r.post_id === post.id && r.user_id === user.id && r.status === "active"));
      const priv = db.postPrivate[post.id];
      if (allowed && priv) return send(res, 200, [{ ...priv, is_exact: true }]);
      return send(res, 200, [{ address: null, pickup_instructions: null, lat: post.lat, lng: post.lng, is_exact: post.location_mode === "exact" }]);
    }
    case "create_post": {
      if (!needUser()) return;
      const shift = args.p_location_mode === "approximate" ? 0.0025 : 0;
      const post = {
        id: randomUUID(),
        author_id: user.id,
        kind: args.p_spot_id ? "spot_update" : "drop",
        spot_id: args.p_spot_id ?? null,
        title: args.p_title,
        tags: args.p_tags,
        note: args.p_note ?? null,
        photo_path: args.p_photo_path ?? null,
        portions_total: args.p_portions,
        portions_left: args.p_portions,
        lat: args.p_lat + shift,
        lng: args.p_lng + shift,
        area_label: args.p_area_label ?? null,
        location_mode: args.p_location_mode ?? "exact",
        starts_at: iso(0),
        ends_at: args.p_ends_at,
        status: "active",
        is_demo: false,
        created_at: iso(0),
      };
      db.posts.push(post);
      db.postPrivate[post.id] = {
        address: args.p_exact_address ?? null,
        lat: args.p_lat,
        lng: args.p_lng,
        pickup_instructions: args.p_pickup_instructions ?? null,
      };
      broadcast(post, "INSERT");
      return send(res, 200, post);
    }
    case "mark_all_gone": {
      if (!needUser()) return;
      const post = db.posts.find((p) => p.id === args.p_post_id && p.author_id === user.id);
      if (!post) return pgError(res, "not_found");
      post.status = "all_gone";
      post.portions_left = 0;
      broadcast(post);
      return send(res, 200, post);
    }
    case "update_post": {
      if (!needUser()) return;
      const post = db.posts.find((p) => p.id === args.p_post_id && p.author_id === user.id);
      if (!post) return pgError(res, "not_found");
      if (args.p_ends_at) post.ends_at = args.p_ends_at;
      broadcast(post);
      return send(res, 200, post);
    }
    case "report_post": {
      if (!needUser()) return;
      if (db.reports.some((r) => r.post_id === args.p_post_id && r.reporter_id === user.id))
        return send(res, 200, "already_reported");
      db.reports.push({ id: randomUUID(), post_id: args.p_post_id, reporter_id: user.id, reason: args.p_reason, created_at: iso(0) });
      return send(res, 200, "reported");
    }
    default:
      return send(res, 404, { code: "PGRST202", message: `Could not find the function public.${fn}` });
  }
}

// ---------- Realtime (accepts joins; pushes post changes) ----------

const sockets = new Set();

function broadcast(post, type = "UPDATE") {
  for (const s of sockets) {
    for (const [topic, { joinRef, ids }] of s.channels) {
      const msg = [joinRef, null, topic, "postgres_changes", { ids, data: { type, schema: "public", table: "posts", record: post, columns: [], commit_timestamp: iso(0), errors: null } }];
      try {
        s.ws.send(JSON.stringify(msg));
      } catch {}
    }
  }
}

// ---------- server ----------

const server = createServer(async (req, res) => {
  if (req.method === "OPTIONS") return send(res, 204);
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const path = url.pathname;

  try {
    if (path === "/__reset" && req.method === "POST") {
      db = fixtures();
      routingDown = false;
      return send(res, 200, { ok: true });
    }
    if (path === "/__map-style.json") {
      // Plain cream map style for offline runs (NEXT_PUBLIC_MAP_STYLE_URL).
      return send(res, 200, { version: 8, sources: {}, layers: [{ id: "background", type: "background", paint: { "background-color": "#FFFDF2" } }] });
    }
    // Routing stand-ins for /api/directions (OSRM_URL, VALHALLA_URL, OSRM_DEMO_URL).
    if (path === "/__routing-down" && req.method === "POST") {
      routingDown = JSON.parse((await readBody(req)).toString() || "{}").down !== false;
      return send(res, 200, { routingDown });
    }
    if (path.startsWith("/__osrm") || path.startsWith("/__valhalla")) {
      if (routingDown || path.startsWith("/__valhalla")) return send(res, 503, { message: "down" });
      const route = mockRoute(path);
      return route ? send(res, 200, route) : send(res, 400, { code: "InvalidQuery" });
    }
    // Photon stand-in for /api/geocode (PHOTON_URL).
    if (path === "/__photon/api/") {
      // A query starting with "outage" acts as if Photon is down.
      if ((url.searchParams.get("q") ?? "").startsWith("outage")) return send(res, 503, { message: "down" });
      return send(res, 200, {
        features: [
          {
            geometry: { coordinates: [3.3792, 6.5244] },
            properties: { osm_id: 1, osm_type: "N", name: "Yaba Market", district: "Yaba", city: "Lagos", country: "Nigeria" },
          },
        ],
      });
    }
    if (path === "/__photon/reverse") {
      return send(res, 200, {
        features: [{ geometry: { coordinates: [3.3792, 6.5244] }, properties: { district: "Yaba", street: "Herbert Macaulay Way", housenumber: "12" } }],
      });
    }
    // Nominatim stand-in, the fallback when Photon is down (NOMINATIM_URL).
    if (path === "/__nominatim/search") {
      return send(res, 200, [
        { osm_id: 2, osm_type: "way", lat: "6.5", lon: "3.38", name: "Outage Close", address: { suburb: "Yaba", city: "Lagos", country: "Nigeria" } },
      ]);
    }
    if (path === "/__state") {
      return send(res, 200, { posts: db.posts, reservations: db.reservations, uploads: [...db.uploads.keys()] });
    }

    // Auth
    if (path === "/auth/v1/otp" && req.method === "POST") return send(res, 200, {});
    if (path === "/auth/v1/verify" && req.method === "POST") {
      // Test convention: token_hash is the email address to sign in as. A typed code
      // ({ email, token }) is accepted only when it is 123456.
      const body = JSON.parse((await readBody(req)).toString() || "{}");
      if (body.token !== undefined && body.token !== "123456") {
        return send(res, 403, { code: "otp_expired", message: "Token has expired or is invalid" });
      }
      const email = body.token_hash ?? body.email;
      if (!email || !email.includes("@")) return send(res, 400, { code: "otp_expired", message: "Token has expired or is invalid" });
      return send(res, 200, sessionFor(userFor(email)));
    }
    if (path === "/auth/v1/user") {
      const user = currentUser(req);
      return user ? send(res, 200, user) : send(res, 401, { code: "bad_jwt", message: "invalid JWT" });
    }
    if (path === "/auth/v1/token") {
      const grant = url.searchParams.get("grant_type");
      const body = JSON.parse((await readBody(req)).toString() || "{}");
      if (grant === "refresh_token" && body.refresh_token?.startsWith("refresh-")) {
        const user = db.users.get(body.refresh_token.slice("refresh-".length));
        if (user) return send(res, 200, sessionFor(user));
      }
      return send(res, 400, { code: "invalid_grant", message: "Invalid Refresh Token" });
    }
    if (path === "/auth/v1/logout") return send(res, 204);

    // REST
    const rpcMatch = path.match(/^\/rest\/v1\/rpc\/([a-z_]+)$/);
    if (rpcMatch) {
      const raw = (await readBody(req)).toString();
      const args = raw ? JSON.parse(raw) : Object.fromEntries(url.searchParams);
      return rpc(req, res, rpcMatch[1], args);
    }
    const tableMatch = path.match(/^\/rest\/v1\/([a-z_]+)$/);
    if (tableMatch && req.method === "GET") return readTable(req, res, tableMatch[1], url.searchParams);

    // Storage
    const upload = path.match(/^\/storage\/v1\/object\/post-photos\/(.+)$/);
    if (upload && req.method === "POST") {
      if (!currentUser(req)) return send(res, 403, { statusCode: "403", error: "Unauthorized", message: "new row violates row-level security policy" });
      const body = await readBody(req);
      db.uploads.set(decodeURIComponent(upload[1]), { type: req.headers["content-type"], size: body.length });
      return send(res, 200, { Key: `post-photos/${upload[1]}`, Id: randomUUID() });
    }
    if (path === "/storage/v1/object/post-photos" && req.method === "DELETE") return send(res, 200, []);
    if (path.startsWith("/storage/v1/object/public/post-photos/")) {
      // 1x1 transparent PNG.
      const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64");
      res.writeHead(200, { "content-type": "image/png", ...CORS });
      return res.end(png);
    }

    send(res, 404, { message: `mock: no route for ${req.method} ${path}` });
  } catch (err) {
    send(res, 500, { message: String(err) });
  }
});

const wss = new WebSocketServer({ noServer: true });
server.on("upgrade", (req, socket, head) => {
  if (!req.url.startsWith("/realtime/v1/websocket")) return socket.destroy();
  wss.handleUpgrade(req, socket, head, (ws) => {
    const state = { ws, channels: new Map() };
    sockets.add(state);
    ws.on("close", () => sockets.delete(state));
    ws.on("message", (data) => {
      let msg;
      try {
        msg = JSON.parse(data.toString());
      } catch {
        return;
      }
      const [joinRef, ref, topic, event, payload] = msg;
      if (event === "phx_join") {
        const bindings = (payload?.config?.postgres_changes ?? []).map((b, i) => ({ ...b, id: 1000 + i }));
        state.channels.set(topic, { joinRef, ids: bindings.map((b) => b.id) });
        ws.send(JSON.stringify([joinRef, ref, topic, "phx_reply", { status: "ok", response: { postgres_changes: bindings } }]));
      } else if (event === "phx_leave") {
        state.channels.delete(topic);
        ws.send(JSON.stringify([joinRef, ref, topic, "phx_reply", { status: "ok", response: {} }]));
      } else {
        ws.send(JSON.stringify([joinRef, ref, topic, "phx_reply", { status: "ok", response: {} }]));
      }
    });
  });
});

server.listen(PORT, () => console.log(`mock supabase on http://localhost:${PORT}`));

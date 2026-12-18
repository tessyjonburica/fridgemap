# FridgeMap MCP Server

*Part of [FridgeMap](../README.md).*

Lets AI assistants (Claude, Cursor, ChatGPT and any other MCP client) find free food in Lagos on [FridgeMap](https://fridgemap-green.vercel.app).

Ask your assistant *"Is there free food near Yaba right now?"* and it answers from FridgeMap's live map: what the food is, how many portions are left, how far away it is, how long is left to collect, and the link to reserve.

## Tools

| Tool | What it does |
|---|---|
| `find_food_nearby` | Free food shared near a place (`"Yaba"`, `"UNILAG"`) or coordinates, nearest first. Filter by radius and food tags. |
| `get_food_post` | One post's details: portions left, pickup window, area, giver's note, reserve link. |
| `list_community_fridges` | Approved community fridges and food banks nearby, with hours and when each was last stocked. |
| `fridgemap_impact` | Platform totals: posts shared, portions collected, community spots, food live right now. |

All four tools are **read-only** (marked `readOnlyHint`). Reserving food stays in the FridgeMap app, where the giver and finder are signed in.

## How it works

```
AI client ──stdio──> fridgemap-mcp ──HTTPS──> FridgeMap (Supabase Postgres)
                                    └───────> Photon (OpenStreetMap place search)
```

- Calls the same SQL functions the FridgeMap map page uses as an anonymous visitor: `nearby_posts` and `nearby_spots` (PostGIS, nearest first), `impact_stats`, and public reads of `posts`.
- **FridgeMap's row-level security still applies to every call.** Hidden posts never come back, and exact pickup addresses live in a private table that anonymous callers cannot read, so the server cannot leak them.
- Coordinates are never returned; results give the area and distance. For "approximate" posts the server tells the assistant that the exact address is shown only after reserving.
- Place names are turned into coordinates with [Photon](https://photon.komoot.io), biased towards Lagos as in the app.
- Inputs are validated with Zod (radius 0.1–50 km, up to 20 results, only FridgeMap's real food tags), and errors come back as readable tool errors instead of crashing the session.

## Use it

Requires Node.js 18 or later.

The server lives in the `mcp/` folder of the FridgeMap repo and has its own `package.json`, separate from the web app.

```bash
git clone https://github.com/tessyjonburica/fridgemap.git
cd fridgemap/mcp
npm install
npm run build
```

### Claude Desktop

Add this to `claude_desktop_config.json`, then restart Claude:

```json
{
  "mcpServers": {
    "fridgemap": {
      "command": "node",
      "args": ["/absolute/path/to/fridgemap/mcp/dist/index.js"]
    }
  }
}
```

### Claude Code

```bash
claude mcp add fridgemap -- node /absolute/path/to/fridgemap/mcp/dist/index.js
```

### Cursor

Add the same `command` and `args` under `mcpServers` in `.cursor/mcp.json`.

### Configuration

It works out of the box against the public FridgeMap project. To point it at another deployment (for example a local Supabase), set:

| Variable | Default |
|---|---|
| `FRIDGEMAP_SUPABASE_URL` | FridgeMap's public project URL |
| `FRIDGEMAP_PUBLISHABLE_KEY` | FridgeMap's publishable (browser) key |
| `FRIDGEMAP_SITE_URL` | `https://fridgemap-green.vercel.app` |

The publishable key is the same one every visitor's browser downloads; it only grants what row-level security allows anonymous users. Never put a service-role key here.

## Development

```bash
npm test          # Vitest: runs the real MCP server against an in-memory client
npm run typecheck
```

The tests connect a real MCP client to the server over an in-memory transport, with FridgeMap's HTTP API replaced by a fake built from real responses. They check the tool list and read-only annotations, place search and km-to-metre conversion, that fully collected posts and coordinates are left out, that unknown food tags are rejected, and the post, fridge and impact outputs.

## License

MIT

#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { FridgeMapClient } from "./fridgemap.js";
import { createServer } from "./server.js";

// FridgeMap's public project. The publishable key is the same one every visitor's
// browser uses; it only grants what row-level security allows anonymous users.
const client = new FridgeMapClient({
  supabaseUrl: process.env.FRIDGEMAP_SUPABASE_URL ?? "https://hsteghffpjwjqjlfqmcq.supabase.co",
  publishableKey: process.env.FRIDGEMAP_PUBLISHABLE_KEY ?? "sb_publishable_-7yF0x8IitVrptJx0HezNg_11zjjBk2",
  siteUrl: process.env.FRIDGEMAP_SITE_URL ?? "https://fridgemap-green.vercel.app",
});

const server = createServer(client);
await server.connect(new StdioServerTransport());
// Logs go to stderr: stdout is reserved for the MCP protocol.
console.error("FridgeMap MCP server running on stdio");

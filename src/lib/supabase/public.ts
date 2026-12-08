import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./env";

/**
 * Cookie-free Supabase client for public reads on the server (detail pages,
 * link preview images). Runs as `anon`, so row-level security still applies.
 */
export function createPublicClient() {
  return createSupabaseClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Public URL of a photo in the `post-photos` bucket. */
export function postPhotoUrl(path: string | null): string | null {
  if (!path) return null;
  return `${SUPABASE_URL}/storage/v1/object/public/post-photos/${path.split("/").map(encodeURIComponent).join("/")}`;
}

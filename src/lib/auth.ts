import "server-only";
import { io } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type SessionUser = { id: string; email: string | null };

/** The signed-in user, or null. Reads cookies, so call it inside a Suspense boundary. */
export async function getSessionUser(): Promise<SessionUser | null> {
  // Checking the session reads the clock (token expiry), so keep it out of prerendering.
  await io();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  return { id: claims.sub, email: typeof claims.email === "string" ? claims.email : null };
}

export type ServerAccountStatus = {
  isBlocked: boolean;
  isAdmin: boolean;
  postsLast24h: number;
  dailyLimit: number;
  nextPostAt: string | null;
};

/** The signed-in person's standing (blocked, admin, posts today). Call after getSessionUser(). */
export async function getAccountStatus(): Promise<ServerAccountStatus | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("my_account_status");
  const row = data?.[0];
  if (error || !row) return null;
  return {
    isBlocked: row.is_blocked,
    isAdmin: row.is_admin,
    postsLast24h: row.posts_last_24h,
    dailyLimit: row.daily_limit,
    nextPostAt: row.next_post_at,
  };
}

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

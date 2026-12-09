"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export type ClientSession =
  | { status: "loading" }
  | { status: "out" }
  | { status: "in"; id: string; email: string | null };

/**
 * The signed-in person in the browser. The proxy has already validated the cookie.
 * Pass what the server already knows (`null` = signed out) so the first paint is
 * right and there's no loading flash; the browser session takes over after that.
 */
export function useSessionUser(initial?: { id: string; email: string | null } | null): ClientSession {
  const [state, setState] = useState<ClientSession>(
    initial === undefined ? { status: "loading" } : initial ? { status: "in", ...initial } : { status: "out" },
  );
  useEffect(() => {
    const supabase = createClient();
    const apply = (u: { id: string; email?: string | null } | null | undefined) =>
      setState(u ? { status: "in", id: u.id, email: u.email ?? null } : { status: "out" });
    supabase.auth.getSession().then(({ data }) => apply(data.session?.user));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => apply(session?.user));
    return () => data.subscription.unsubscribe();
  }, []);
  return state;
}

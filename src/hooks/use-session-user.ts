"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export type ClientSession =
  | { status: "loading" }
  | { status: "out" }
  | { status: "in"; id: string; email: string | null };

/** The signed-in person in the browser. The proxy has already validated the cookie. */
export function useSessionUser(): ClientSession {
  const [state, setState] = useState<ClientSession>({ status: "loading" });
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

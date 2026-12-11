"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LogOut, MapPinPlus, ShieldCheck, UserRound, Utensils } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils/cn";
import { ProfileAvatar, characterFor } from "@/components/avatars/profile-characters";
import { SOCIAL_LINKS } from "@/components/marketing/social-links";

type State = { status: "loading" } | { status: "out" } | { status: "in"; id: string; email: string | null; admin?: boolean };

/** "Sign in" link, or the signed-in person's profile character with a small menu. */
export function AccountButton({ className, compact = false }: { className?: string; compact?: boolean }) {
  const [pathname, setPathname] = useState<string | null>(null);
  const [state, setState] = useState<State>({ status: "loading" });
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const supabase = createClient();
    // getSession reads the cookie locally; the proxy has already validated it.
    supabase.auth.getSession().then(({ data }) => {
      // Read here rather than with usePathname so the header can prerender.
      setPathname(window.location.pathname);
      const u = data.session?.user;
      setState(u ? { status: "in", id: u.id, email: u.email ?? null } : { status: "out" });
      if (u) {
        // Only admins get the Admin link; is_admin() answers for the signed-in person.
        supabase.rpc("is_admin").then(({ data: admin }) => {
          if (admin) setState((s) => (s.status === "in" ? { ...s, admin: true } : s));
        });
      }
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user;
      setState(u ? { status: "in", id: u.id, email: u.email ?? null } : { status: "out" });
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !wrapRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  if (state.status === "loading") return <span className={cn("block size-11", className)} aria-hidden />;

  if (state.status === "out") {
    const next = pathname && pathname !== "/" && pathname !== "/signin" ? `?next=${encodeURIComponent(pathname)}` : "";
    if (compact) {
      return (
        <Link
          href={`/signin${next}`}
          aria-label="Sign in"
          className={cn(
            "grid size-11 place-items-center rounded-full border border-hairline bg-white text-ink-70 shadow-soft-sm transition-colors hover:text-ink",
            className,
          )}
        >
          <UserRound className="size-5" aria-hidden />
        </Link>
      );
    }
    return (
      <Link
        href={`/signin${next}`}
        className={cn(
          "inline-flex h-11 items-center rounded-full px-4 text-[15px] text-ink-70 transition-colors hover:bg-black/5 hover:text-ink",
          className,
        )}
      >
        Sign in
      </Link>
    );
  }

  const character = characterFor(state.id);
  return (
    <div ref={wrapRef} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Your account"
        className="group grid size-11 place-items-center rounded-full shadow-soft-sm transition-transform hover:scale-105"
      >
        <ProfileAvatar userId={state.id} />
      </button>
      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-[calc(100%+8px)] z-50 w-64 animate-pop-in rounded-3xl border border-hairline bg-white p-2 shadow-soft-lg"
        >
          <div className="flex items-center gap-3 px-3 py-2">
            <ProfileAvatar userId={state.id} size="lg" className="size-14" />
            <div className="min-w-0">
              <p className="text-[15px] text-ink">You&apos;re {character.name}</p>
              <p className="truncate text-xs text-ink-muted">{state.email ?? "Signed in"}</p>
            </div>
          </div>
          <Link
            href="/me"
            role="menuitem"
            className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2.5 text-left text-[15px] text-ink hover:bg-section"
          >
            <Utensils className="size-4 text-ink-70" aria-hidden />
            My food
          </Link>
          <Link
            href="/suggest-spot"
            role="menuitem"
            className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2.5 text-left text-[15px] text-ink hover:bg-section"
          >
            <MapPinPlus className="size-4 text-ink-70" aria-hidden />
            Suggest a spot
          </Link>
          {state.admin ? (
            <Link
              href="/admin"
              role="menuitem"
              className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2.5 text-left text-[15px] text-ink hover:bg-section"
            >
              <ShieldCheck className="size-4 text-ink-70" aria-hidden />
              Admin
            </Link>
          ) : null}
          <form action="/auth/signout" method="post">
            <button
              type="submit"
              role="menuitem"
              className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2.5 text-left text-[15px] text-ink hover:bg-section"
            >
              <LogOut className="size-4 text-ink-70" aria-hidden />
              Sign out
            </button>
          </form>
          <div className="mt-1 flex items-center gap-1 border-t border-hairline px-1.5 pt-1.5">
            {SOCIAL_LINKS.map(({ href, handle, site, Logo }) => (
              <a
                key={site}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                role="menuitem"
                aria-label={`@${handle} on ${site} (opens in a new tab)`}
                title={`@${handle} on ${site}`}
                className="grid size-9 place-items-center rounded-full text-ink-muted transition-colors hover:bg-section hover:text-ink"
              >
                <Logo className="size-3.5" />
              </a>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

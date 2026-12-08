"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Ban, Check, EyeOff, Flag, MapPin, RotateCcw, Search, ThumbsUp, UserRound, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { PASTEL_BG, pastelForTags } from "@/lib/food";
import { timeAgo } from "@/lib/format";
import { directionsUrl } from "@/lib/share";
import { SPOT_KIND_LABEL } from "@/lib/spots";
import { REPORT_REASON_LABEL, codeOf, type ReportReason } from "@/lib/safety";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";
import { useNow } from "@/hooks/use-now";
import { FoodSticker, FridgeSticker } from "@/components/stickers/stickers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";

type Fns = Database["public"]["Functions"];
type ReportRow = Fns["admin_report_queue"]["Returns"][number];
type SpotRow = Fns["admin_spot_queue"]["Returns"][number];
type UserRow = Fns["admin_search_users"]["Returns"][number];
type ReportEntry = { reason: ReportReason; note: string | null; created_at: string };

type Tab = "reports" | "spots" | "people";

function adminErrorMessage(message: string | undefined): string {
  switch (codeOf(message)) {
    case "forbidden":
      return "Your account isn't an admin any more. Reload the page.";
    case "cannot_block_admin":
      return "Admins can't be blocked. Remove their admin role first.";
    case "not_found":
      return "That's gone already. Refreshing the list.";
    default:
      return "That didn't work. Please try again.";
  }
}

async function call<T>(p: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await p;
  if (error) throw new Error(adminErrorMessage(error.message));
  return data;
}

const db = () => createClient();

export function AdminApp({ myId }: { myId: string }) {
  const [tab, setTab] = useState<Tab>("reports");

  const reports = useQuery({
    queryKey: ["admin", "reports"],
    queryFn: async () => (await call(db().rpc("admin_report_queue"))) ?? [],
    refetchInterval: 60_000,
  });
  const spots = useQuery({
    queryKey: ["admin", "spots"],
    queryFn: async () => (await call(db().rpc("admin_spot_queue"))) ?? [],
    refetchInterval: 120_000,
  });

  const openReports = (reports.data ?? []).filter((r) => r.status !== "hidden").length;
  const hiddenReports = (reports.data ?? []).filter((r) => r.status === "hidden").length;
  const pendingSpots = (spots.data ?? []).filter((s) => s.status === "pending").length;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-3xl leading-tight text-ink">Keep FridgeMap safe</h1>
        <p className="mt-1 text-sm text-ink-70">
          Posts reported by 3 people are hidden automatically and wait here for a decision.
        </p>
      </div>

      <div role="tablist" aria-label="Admin sections" className="flex gap-1.5 overflow-x-auto rounded-full bg-section p-1.5">
        <TabButton id="reports" tab={tab} setTab={setTab} count={openReports + hiddenReports} urgent={hiddenReports > 0}>
          Reports
        </TabButton>
        <TabButton id="spots" tab={tab} setTab={setTab} count={pendingSpots} urgent={pendingSpots > 0}>
          Spots
        </TabButton>
        <TabButton id="people" tab={tab} setTab={setTab}>
          People
        </TabButton>
      </div>

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === "reports" ? (
          <ReportsPanel query={reports} myId={myId} />
        ) : tab === "spots" ? (
          <SpotsPanel query={spots} />
        ) : (
          <PeoplePanel myId={myId} />
        )}
      </div>
    </div>
  );
}

function TabButton({
  id,
  tab,
  setTab,
  count,
  urgent,
  children,
}: {
  id: Tab;
  tab: Tab;
  setTab: (t: Tab) => void;
  count?: number;
  urgent?: boolean;
  children: ReactNode;
}) {
  const selected = tab === id;
  return (
    <button
      type="button"
      role="tab"
      id={`tab-${id}`}
      aria-selected={selected}
      aria-controls={`panel-${id}`}
      onClick={() => setTab(id)}
      className={cn(
        "inline-flex h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 text-[15px] transition-all",
        selected ? "bg-white text-ink shadow-soft-sm" : "text-ink-70 hover:text-ink",
      )}
    >
      {children}
      {count ? (
        <span
          className={cn(
            "grid min-w-6 place-items-center rounded-full px-1.5 text-xs leading-6",
            urgent ? "bg-error text-white" : "bg-deep/10 text-deep",
          )}
        >
          {count}
        </span>
      ) : null}
    </button>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-3" role="status" aria-label="Loading">
      <Skeleton className="h-36 w-full rounded-card-sm" />
      <Skeleton className="h-36 w-full rounded-card-sm" />
    </div>
  );
}

function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-card-sm bg-section p-4 text-sm text-ink-70">
      Couldn&apos;t load this.
      <Button size="sm" variant="ghost" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

/** A destructive action that needs a second tap to confirm. */
function ConfirmButton({
  label,
  confirmLabel,
  icon,
  onConfirm,
  loading,
  variant = "ghost",
}: {
  label: string;
  confirmLabel: string;
  icon: ReactNode;
  onConfirm: () => void;
  loading?: boolean;
  variant?: "ghost" | "primary";
}) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 5000);
    return () => clearTimeout(t);
  }, [armed]);
  return armed ? (
    <Button
      size="sm"
      loading={loading}
      onClick={() => onConfirm()}
      className="border-error bg-error text-white hover:bg-error/90"
      icon={icon}
    >
      {confirmLabel}
    </Button>
  ) : (
    <Button size="sm" variant={variant} onClick={() => setArmed(true)} icon={icon} className={variant === "ghost" ? "bg-white" : undefined}>
      {label}
    </Button>
  );
}

// ---------------------------------------------------------------------------
// Reports

function ReportsPanel({ query, myId }: { query: ReturnType<typeof useQuery<ReportRow[]>>; myId: string }) {
  if (query.isPending) return <ListSkeleton />;
  if (query.error) return <LoadError onRetry={() => query.refetch()} />;
  const rows = query.data ?? [];
  if (rows.length === 0) {
    return (
      <EmptyState
        mood="happy"
        title="No reports. Lovely."
        description="When someone reports a post, it shows up here."
      />
    );
  }
  const hidden = rows.filter((r) => r.status === "hidden");
  const visible = rows.filter((r) => r.status !== "hidden");
  return (
    <div className="space-y-6">
      {hidden.length > 0 ? (
        <section className="space-y-3" aria-labelledby="hidden-h">
          <h2 id="hidden-h" className="text-lg text-ink">
            Hidden, waiting for you <span className="text-ink-muted">({hidden.length})</span>
          </h2>
          <div className="grid gap-3 lg:grid-cols-2">
            {hidden.map((r) => (
              <ReportCard key={r.post_id} row={r} myId={myId} />
            ))}
          </div>
        </section>
      ) : null}
      {visible.length > 0 ? (
        <section className="space-y-3" aria-labelledby="visible-h">
          <h2 id="visible-h" className="text-lg text-ink">
            Reported, still visible <span className="text-ink-muted">({visible.length})</span>
          </h2>
          <div className="grid gap-3 lg:grid-cols-2">
            {visible.map((r) => (
              <ReportCard key={r.post_id} row={r} myId={myId} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

function ReportCard({ row, myId }: { row: ReportRow; myId: string }) {
  const now = useNow();
  const queryClient = useQueryClient();
  const hidden = row.status === "hidden";
  const entries = (Array.isArray(row.reports) ? row.reports : []) as unknown as ReportEntry[];
  const reasons = Object.entries(
    entries.reduce<Record<string, number>>((acc, e) => ({ ...acc, [e.reason]: (acc[e.reason] ?? 0) + 1 }), {}),
  ).sort((a, b) => b[1] - a[1]);
  const notes = entries.filter((e) => e.note);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["admin"] });
  };
  const setHidden = useMutation({
    mutationFn: (h: boolean) => call(db().rpc("admin_set_post_hidden", { p_post_id: row.post_id, p_hidden: h })),
    onSettled: refresh,
  });
  const dismiss = useMutation({
    mutationFn: () => call(db().rpc("admin_dismiss_reports", { p_post_id: row.post_id })),
    onSettled: refresh,
  });
  const block = useMutation({
    mutationFn: (b: boolean) => call(db().rpc("admin_set_user_blocked", { p_user_id: row.author_id!, p_blocked: b })),
    onSettled: refresh,
  });
  const error = setHidden.error ?? dismiss.error ?? block.error;
  const statusLabel =
    row.status === "hidden" ? "Hidden" : row.status === "active" ? "Live" : row.status === "all_gone" ? "All gone" : "Ended";

  return (
    <article
      className={cn(
        "flex flex-col gap-4 rounded-card-sm border-2 bg-white p-4",
        hidden ? "border-error/30" : "border-hairline",
      )}
    >
      <div className="flex items-start gap-3">
        <span className={cn("grid size-12 shrink-0 place-items-center rounded-2xl", PASTEL_BG[pastelForTags(row.tags)])}>
          <FoodSticker tag={row.tags[0] ?? "other"} className="size-8" />
        </span>
        <div className="min-w-0 flex-1">
          {hidden ? (
            <p className="truncate text-lg text-ink">{row.title}</p>
          ) : (
            <Link href={`/p/${row.post_id}`} className="block truncate text-lg text-ink underline-offset-2 hover:underline">
              {row.title}
            </Link>
          )}
          <p className="text-xs text-ink-muted">
            {row.area_label ?? "No area"}
            {now !== null ? ` · posted ${timeAgo(row.created_at, now)}` : ""}
          </p>
        </div>
        <Badge tone={hidden ? "dark" : row.status === "active" ? "fresh" : "gone"}>{statusLabel}</Badge>
      </div>

      <div className="rounded-2xl bg-blush/60 p-3">
        <p className="flex items-center gap-1.5 text-sm text-ink">
          <Flag className="size-4" aria-hidden />
          {row.report_count} {row.report_count === 1 ? "report" : "reports"}
          {now !== null ? <span className="text-ink-muted">· latest {timeAgo(row.last_reported_at, now)}</span> : null}
        </p>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {reasons.map(([reason, n]) => (
            <li key={reason} className="rounded-full bg-white px-2.5 py-1 text-xs text-ink-70">
              {REPORT_REASON_LABEL[reason as ReportReason] ?? reason}
              {n > 1 ? ` ×${n}` : ""}
            </li>
          ))}
        </ul>
        {notes.length > 0 ? (
          <ul className="mt-2 space-y-1">
            {notes.slice(0, 3).map((n, i) => (
              <li key={i} className="text-sm italic text-ink-70">
                &ldquo;{n.note}&rdquo;
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <p className="flex items-center gap-2 text-sm text-ink-70">
        <UserRound className="size-4 shrink-0" aria-hidden />
        {row.author_id ? (
          <span className="min-w-0 truncate">
            <span className="text-ink">{row.author_name ?? "Unknown"}</span>
            {row.author_email ? ` · ${row.author_email}` : ""}
            {row.author_blocked ? " · blocked" : ""}
          </span>
        ) : (
          <span>Demo post (no giver)</span>
        )}
      </p>

      <div className="flex flex-wrap gap-2">
        {hidden ? (
          <Button
            size="sm"
            loading={setHidden.isPending}
            onClick={() => setHidden.mutate(false)}
            icon={<RotateCcw className="size-4" aria-hidden />}
          >
            Put it back
          </Button>
        ) : (
          <>
            <Button
              size="sm"
              loading={setHidden.isPending}
              onClick={() => setHidden.mutate(true)}
              icon={<EyeOff className="size-4" aria-hidden />}
            >
              Hide post
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="bg-white"
              loading={dismiss.isPending}
              onClick={() => dismiss.mutate()}
              icon={<ThumbsUp className="size-4" aria-hidden />}
            >
              Looks fine
            </Button>
          </>
        )}
        {row.author_id && row.author_id !== myId && !row.author_is_admin ? (
          row.author_blocked ? (
            <Button
              size="sm"
              variant="subtle"
              loading={block.isPending}
              onClick={() => block.mutate(false)}
              icon={<Check className="size-4" aria-hidden />}
            >
              Unblock giver
            </Button>
          ) : (
            <ConfirmButton
              label="Block giver"
              confirmLabel="Tap again to block"
              icon={<Ban className="size-4" aria-hidden />}
              loading={block.isPending}
              onConfirm={() => block.mutate(true)}
            />
          )
        ) : null}
      </div>
      {hidden ? (
        <p className="-mt-2 text-xs text-ink-muted">Putting it back clears its reports.</p>
      ) : null}
      {error ? (
        <p className="text-sm text-error" role="alert">
          {error.message}
        </p>
      ) : null}
    </article>
  );
}

// ---------------------------------------------------------------------------
// Spots

function SpotsPanel({ query }: { query: ReturnType<typeof useQuery<SpotRow[]>> }) {
  if (query.isPending) return <ListSkeleton />;
  if (query.error) return <LoadError onRetry={() => query.refetch()} />;
  const rows = query.data ?? [];
  const pending = rows.filter((s) => s.status === "pending");
  const decided = rows.filter((s) => s.status !== "pending");
  return (
    <div className="space-y-6">
      {pending.length === 0 ? (
        <EmptyState
          mood="sleepy"
          title="No spots to check"
          description="New suggestions from /suggest-spot show up here."
        />
      ) : (
        <section className="space-y-3" aria-labelledby="pending-h">
          <h2 id="pending-h" className="text-lg text-ink">
            Waiting for review <span className="text-ink-muted">({pending.length})</span>
          </h2>
          <div className="grid gap-3 lg:grid-cols-2">
            {pending.map((s) => (
              <SpotCard key={s.id} spot={s} />
            ))}
          </div>
        </section>
      )}
      {decided.length > 0 ? (
        <section className="space-y-3" aria-labelledby="decided-h">
          <h2 id="decided-h" className="text-lg text-ink">
            Decided in the last 30 days
          </h2>
          <div className="grid gap-3 lg:grid-cols-2">
            {decided.map((s) => (
              <SpotCard key={s.id} spot={s} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

function SpotCard({ spot }: { spot: SpotRow }) {
  const now = useNow();
  const queryClient = useQueryClient();
  const set = useMutation({
    mutationFn: (status: SpotRow["status"]) => call(db().rpc("admin_set_spot_status", { p_spot_id: spot.id, p_status: status })),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["admin", "spots"] }),
  });
  const pending = spot.status === "pending";
  return (
    <article className="flex flex-col gap-3 rounded-card-sm border-2 border-hairline bg-white p-4">
      <div className="flex items-start gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-sky">
          <FridgeSticker className="size-8" />
        </span>
        <div className="min-w-0 flex-1">
          {spot.status === "approved" ? (
            <Link href={`/s/${spot.id}`} className="block truncate text-lg text-ink underline-offset-2 hover:underline">
              {spot.name}
            </Link>
          ) : (
            <p className="truncate text-lg text-ink">{spot.name}</p>
          )}
          <p className="text-xs text-ink-muted">
            {SPOT_KIND_LABEL[spot.kind]}
            {spot.area_label ? ` · ${spot.area_label}` : ""}
            {now !== null ? ` · ${timeAgo(spot.created_at, now)}` : ""}
          </p>
        </div>
        {!pending ? (
          <Badge tone={spot.status === "approved" ? "fresh" : "gone"}>
            {spot.status === "approved" ? "Approved" : "Rejected"}
          </Badge>
        ) : null}
      </div>
      <dl className="space-y-1 text-sm text-ink-70">
        {spot.address ? (
          <div className="flex gap-2">
            <dt className="sr-only">Address</dt>
            <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
            <dd>{spot.address}</dd>
          </div>
        ) : null}
        {spot.hours_text ? (
          <div>
            <dt className="inline text-ink-muted">Hours: </dt>
            <dd className="inline">{spot.hours_text}</dd>
          </div>
        ) : null}
        {spot.description ? (
          <div>
            <dt className="sr-only">Description</dt>
            <dd className="whitespace-pre-line">{spot.description}</dd>
          </div>
        ) : null}
        <div>
          <dt className="inline text-ink-muted">Suggested by: </dt>
          <dd className="inline">
            {spot.suggester_name ?? "Unknown"}
            {spot.suggester_email ? ` · ${spot.suggester_email}` : ""}
          </dd>
        </div>
      </dl>
      <a
        href={directionsUrl(spot.lat, spot.lng)}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex w-fit items-center gap-1.5 text-sm text-deep underline underline-offset-2"
      >
        Check the location on Google Maps
      </a>
      <div className="flex flex-wrap gap-2">
        {pending ? (
          <>
            <Button size="sm" loading={set.isPending && set.variables === "approved"} disabled={set.isPending} onClick={() => set.mutate("approved")} icon={<Check className="size-4" aria-hidden />}>
              Approve
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="bg-white"
              loading={set.isPending && set.variables === "rejected"}
              disabled={set.isPending}
              onClick={() => set.mutate("rejected")}
              icon={<X className="size-4" aria-hidden />}
            >
              Reject
            </Button>
          </>
        ) : (
          <Button
            size="sm"
            variant="subtle"
            loading={set.isPending}
            onClick={() => set.mutate("pending")}
            icon={<RotateCcw className="size-4" aria-hidden />}
          >
            Undo
          </Button>
        )}
      </div>
      {set.error ? (
        <p className="text-sm text-error" role="alert">
          {set.error.message}
        </p>
      ) : null}
    </article>
  );
}

// ---------------------------------------------------------------------------
// People

function PeoplePanel({ myId }: { myId: string }) {
  const [input, setInput] = useState("");
  const [q, setQ] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setQ(input.trim()), 300);
    return () => clearTimeout(t);
  }, [input]);

  const people = useQuery({
    queryKey: ["admin", "people", q],
    queryFn: () => call(db().rpc("admin_search_users", q ? { p_query: q } : {})),
  });

  return (
    <div className="space-y-4">
      <label className="relative block">
        <span className="sr-only">Find someone by name or email</span>
        <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-ink-muted" aria-hidden />
        <input
          type="search"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Find someone by name or email"
          className="h-14 w-full rounded-full border-2 border-hairline bg-white pl-12 pr-4 text-[17px] text-ink outline-none placeholder:text-ink-muted focus:border-deep/50"
        />
      </label>
      <h2 className="text-sm text-ink-70">{q ? `People matching “${q}”` : "Blocked people"}</h2>
      {people.isPending ? (
        <ListSkeleton />
      ) : people.error ? (
        <LoadError onRetry={() => people.refetch()} />
      ) : (people.data ?? []).length === 0 ? (
        <p className="rounded-card-sm bg-section p-4 text-sm text-ink-70">
          {q ? "No one matches that." : "Nobody is blocked. Search above to find someone."}
        </p>
      ) : (
        <ul className="grid gap-2 lg:grid-cols-2">
          {(people.data ?? []).map((u) => (
            <PersonRow key={u.id} user={u} isMe={u.id === myId} />
          ))}
        </ul>
      )}
    </div>
  );
}

function PersonRow({ user, isMe }: { user: UserRow; isMe: boolean }) {
  const now = useNow();
  const queryClient = useQueryClient();
  const block = useMutation({
    mutationFn: (b: boolean) => call(db().rpc("admin_set_user_blocked", { p_user_id: user.id, p_blocked: b })),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["admin"] }),
  });
  return (
    <li className="flex flex-col gap-3 rounded-card-sm border-2 border-hairline bg-white p-4">
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "grid size-11 shrink-0 place-items-center rounded-full text-lg",
            user.is_blocked ? "bg-section text-ink-muted" : "bg-accent text-ink",
          )}
          aria-hidden
        >
          {(user.display_name[0] ?? "?").toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-ink">
            {user.display_name}
            {isMe ? <span className="text-ink-muted"> (you)</span> : null}
          </p>
          <p className="truncate text-sm text-ink-70">{user.email ?? "No email"}</p>
          <p className="text-xs text-ink-muted">
            {user.shares_count} shared · {user.reports_received} reports on their posts
            {now !== null ? ` · joined ${timeAgo(user.created_at, now)}` : ""}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          {user.is_admin ? <Badge tone="dark">Admin</Badge> : null}
          {user.is_blocked ? <Badge tone="gone">Blocked</Badge> : null}
        </div>
      </div>
      {!user.is_admin ? (
        <div className="flex flex-wrap gap-2">
          {user.is_blocked ? (
            <Button
              size="sm"
              variant="ghost"
              className="bg-white"
              loading={block.isPending}
              onClick={() => block.mutate(false)}
              icon={<Check className="size-4" aria-hidden />}
            >
              Unblock
            </Button>
          ) : (
            <ConfirmButton
              label="Block"
              confirmLabel="Tap again to block"
              icon={<Ban className="size-4" aria-hidden />}
              loading={block.isPending}
              onConfirm={() => block.mutate(true)}
            />
          )}
          {!user.is_blocked ? (
            <p className="self-center text-xs text-ink-muted">Blocking hides their live posts.</p>
          ) : null}
        </div>
      ) : null}
      {block.error ? (
        <p className="text-sm text-error" role="alert">
          {block.error.message}
        </p>
      ) : null}
    </li>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Flag, X } from "lucide-react";
import { REPORT_REASONS, REPORT_REASON_LABEL, fetchMyReport, reportPost, type ReportReason, type SafetyError } from "@/lib/safety";
import { useSessionUser } from "@/hooks/use-session-user";
import { useAccountStatus } from "@/hooks/use-account-status";
import { cn } from "@/lib/utils/cn";

/**
 * Two taps: "Report" opens the reasons, tapping a reason sends it.
 * Hidden for the post's own giver.
 */
export function ReportButton({ postId, authorId, className }: { postId: string; authorId: string | null; className?: string }) {
  const session = useSessionUser();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const userId = session.status === "in" ? session.id : null;
  const key = ["my-report", postId, userId];
  const account = useAccountStatus(userId);

  const mine = useQuery({
    queryKey: key,
    queryFn: () => fetchMyReport(postId, userId!),
    enabled: !!userId,
  });

  const send = useMutation<unknown, SafetyError, ReportReason>({
    mutationFn: (reason) => reportPost(postId, reason),
    onSuccess: (_res, reason) => {
      queryClient.setQueryData(key, reason);
      setOpen(false);
      // A third report hides the post; show that straight away.
      queryClient.invalidateQueries({ queryKey: ["post-live", postId] });
    },
  });

  useEffect(() => {
    if (open) panelRef.current?.querySelector<HTMLButtonElement>("button[data-reason]")?.focus();
  }, [open]);

  if (session.status === "loading") return null;
  if (userId && (authorId === userId || account.data?.is_blocked)) return null;

  const reported = mine.data ?? null;
  if (reported) {
    return (
      <p
        className={cn("flex items-center gap-2 rounded-card-sm bg-section px-4 py-3 text-sm text-ink-70", className)}
        role="status"
      >
        <Check className="size-4 shrink-0 text-deep" aria-hidden />
        <span>
          Thanks, you reported this as &ldquo;{REPORT_REASON_LABEL[reported].toLowerCase()}&rdquo;. If 3 people report a
          post, it&apos;s hidden until we check it.
        </span>
      </p>
    );
  }

  if (!open) {
    const signinHref = `/signin?next=${encodeURIComponent(`/p/${postId}`)}`;
    const trigger = "inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm text-ink-70 transition-colors hover:bg-black/5 hover:text-ink";
    return (
      <div className={cn("flex justify-center", className)}>
        {userId ? (
          <button type="button" onClick={() => setOpen(true)} className={trigger} aria-expanded={false}>
            <Flag className="size-4" aria-hidden />
            Report a problem with this post
          </button>
        ) : (
          <Link href={signinHref} className={trigger}>
            <Flag className="size-4" aria-hidden />
            Report a problem (sign in)
          </Link>
        )}
      </div>
    );
  }

  return (
    <section
      ref={panelRef}
      className={cn("animate-pop-in rounded-card-sm border-2 border-hairline bg-white p-4", className)}
      aria-labelledby="report-title"
      onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h2 id="report-title" className="text-lg text-ink">
            What&apos;s wrong?
          </h2>
          <p className="text-sm text-ink-70">Tap one. The giver won&apos;t see who reported.</p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close"
          className="grid size-11 shrink-0 place-items-center rounded-full text-ink-70 hover:bg-black/5 hover:text-ink"
        >
          <X className="size-5" aria-hidden />
        </button>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {REPORT_REASONS.map((r) => {
          const sending = send.isPending && send.variables === r.value;
          return (
            <button
              key={r.value}
              type="button"
              data-reason={r.value}
              disabled={send.isPending}
              onClick={() => send.mutate(r.value)}
              className={cn(
                "flex min-h-14 flex-col items-start justify-center rounded-2xl border-2 border-hairline bg-paper px-4 py-2.5 text-left transition-all hover:border-deep/40 hover:bg-white focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-60",
                sending && "border-deep bg-mint",
              )}
            >
              <span className="text-[15px] text-ink">{sending ? "Sending…" : r.label}</span>
              <span className="text-xs text-ink-muted">{r.hint}</span>
            </button>
          );
        })}
      </div>
      {send.error ? (
        <p className="mt-3 text-sm text-error" role="alert">
          {send.error.message}
        </p>
      ) : null}
    </section>
  );
}

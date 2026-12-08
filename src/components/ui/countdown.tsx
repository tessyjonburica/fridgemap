"use client";

import { Clock } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { timeLeft } from "@/lib/format";
import { useNow } from "@/hooks/use-now";

/** Live "Ends in 1h 20m" label. Turns amber when under 45 minutes. */
export function Countdown({
  endsAt,
  className,
  showIcon = true,
}: {
  endsAt: string;
  className?: string;
  showIcon?: boolean;
}) {
  const now = useNow();
  // Before hydration, render a stable placeholder so server and client match.
  const t = now === null ? null : timeLeft(endsAt, now);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-sm tabular-nums",
        t?.ended ? "text-ink-muted" : t?.endingSoon ? "text-[#9A6B00]" : "text-ink-70",
        className,
      )}
    >
      {showIcon ? <Clock className="size-3.5" aria-hidden /> : null}
      <time dateTime={endsAt}>{t ? t.label : " "}</time>
    </span>
  );
}

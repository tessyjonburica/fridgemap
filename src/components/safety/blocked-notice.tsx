import { PauseCircle } from "lucide-react";
import { BLOCKED_BODY, BLOCKED_TITLE } from "@/lib/safety";
import { cn } from "@/lib/utils/cn";

/** Shown in place of "I'm coming", the share flow and the spot form for a blocked account. */
export function BlockedNotice({ className }: { className?: string }) {
  return (
    <section
      className={cn("flex gap-3 rounded-card-sm border-2 border-hairline bg-blush p-5", className)}
      role="status"
      aria-label={BLOCKED_TITLE}
    >
      <PauseCircle className="mt-0.5 size-6 shrink-0 text-ink" aria-hidden />
      <div>
        <h2 className="text-lg text-ink">{BLOCKED_TITLE}</h2>
        <p className="mt-1 text-sm leading-relaxed text-ink-70">{BLOCKED_BODY}</p>
      </div>
    </section>
  );
}

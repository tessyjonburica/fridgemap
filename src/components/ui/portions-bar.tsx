"use client";

import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils/cn";

/** "12 of 30 left" with a soft progress bar that animates when the count changes. */
export function PortionsBar({
  left,
  total,
  className,
  compact = false,
}: {
  left: number;
  total: number;
  className?: string;
  compact?: boolean;
}) {
  const reduce = useReducedMotion();
  const pct = total > 0 ? Math.max(0, Math.min(1, left / total)) : 0;
  const low = left > 0 && pct <= 0.25;

  return (
    <div className={cn("w-full", className)}>
      <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm">
        <span className="text-ink">
          {left === 0 ? (
            <span className="text-ink-muted">All reserved</span>
          ) : (
            <>
              <motion.span
                key={left}
                initial={reduce ? false : { y: -6, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                className="inline-block tabular-nums"
              >
                {left}
              </motion.span>{" "}
              {compact ? "left" : left === 1 ? "portion left" : "portions left"}
            </>
          )}
        </span>
        {!compact ? <span className="text-xs text-ink-muted tabular-nums">of {total}</span> : null}
      </div>
      <div
        className="h-2 overflow-hidden rounded-full bg-black/5"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={left}
        aria-label="Portions left"
      >
        <motion.div
          className={cn("h-full rounded-full", low ? "bg-warning" : "bg-accent")}
          initial={false}
          animate={{ width: `${pct * 100}%` }}
          transition={reduce ? { duration: 0 } : { duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        />
      </div>
    </div>
  );
}

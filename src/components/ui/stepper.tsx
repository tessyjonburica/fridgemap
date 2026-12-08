"use client";

import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils/cn";

/** Big-tap −/+ number picker. */
export function Stepper({
  value,
  min,
  max,
  onChange,
  label,
  unit,
  className,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (n: number) => void;
  label: string;
  unit: (n: number) => string;
  className?: string;
}) {
  const btn =
    "grid size-11 place-items-center rounded-full border-2 border-hairline bg-white text-ink transition-all hover:border-deep/40 active:scale-95 disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
  return (
    <div className={cn("flex items-center gap-3", className)} role="group" aria-label={label}>
      <button type="button" className={btn} onClick={() => onChange(value - 1)} disabled={value <= min} aria-label="One fewer">
        <Minus className="size-5" aria-hidden />
      </button>
      <output className="min-w-[6.5rem] text-center text-lg tabular-nums text-ink" aria-live="polite">
        {value} {unit(value)}
      </output>
      <button type="button" className={btn} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="One more">
        <Plus className="size-5" aria-hidden />
      </button>
    </div>
  );
}

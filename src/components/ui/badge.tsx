import type { ComponentProps } from "react";
import { cn } from "@/lib/utils/cn";

type Tone = "neutral" | "fresh" | "soon" | "gone" | "demo" | "dark";

const tones: Record<Tone, string> = {
  neutral: "bg-white text-ink-70 border-hairline",
  fresh: "bg-mint text-deep border-accent/40",
  soon: "bg-butter text-[#7A5A00] border-warning/30",
  gone: "bg-section text-ink-muted border-hairline",
  demo: "bg-sky text-[#1E4E8C] border-[#1E4E8C]/15",
  dark: "bg-deep text-white border-transparent",
};

/** Small status pill. `live` adds a pulsing dot. */
export function Badge({
  tone = "neutral",
  live = false,
  className,
  children,
  ...props
}: ComponentProps<"span"> & { tone?: Tone; live?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs",
        tones[tone],
        className,
      )}
      {...props}
    >
      {live ? (
        <span className="relative flex size-2" aria-hidden>
          <span className="absolute inline-flex size-full animate-pulse-ring rounded-full bg-accent" />
          <span className="relative inline-flex size-2 rounded-full bg-accent" />
        </span>
      ) : null}
      {children}
    </span>
  );
}

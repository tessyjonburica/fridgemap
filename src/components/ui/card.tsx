import type { ComponentProps } from "react";
import { cn } from "@/lib/utils/cn";
import { PASTEL_BG, type Pastel } from "@/lib/food";

type CardProps = ComponentProps<"div"> & {
  /** Pastel background instead of white. */
  tone?: Pastel | "white" | "deep";
  /** Lift slightly on hover (for clickable cards). */
  interactive?: boolean;
};

export function Card({ tone = "white", interactive, className, ...props }: CardProps) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-card-sm border-2 border-hairline md:rounded-card",
        tone === "white" && "bg-white",
        tone === "deep" && "border-white/10 bg-deep text-white",
        tone !== "white" && tone !== "deep" && PASTEL_BG[tone],
        interactive &&
          "cursor-pointer transition-all duration-300 ease-soft hover:-translate-y-0.5 hover:shadow-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        className,
      )}
      {...props}
    />
  );
}

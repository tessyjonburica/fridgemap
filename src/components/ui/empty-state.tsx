import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";
import { BlobBuddy } from "@/components/stickers/stickers";

/** Friendly empty / error state with the blob buddy. */
export function EmptyState({
  title,
  description,
  action,
  mood = "happy",
  className,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  mood?: "happy" | "sleepy" | "curious";
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center px-6 py-10 text-center", className)}>
      <BlobBuddy mood={mood} className="mb-5 h-20 w-28 animate-float" />
      <h3 className="text-xl text-ink">{title}</h3>
      {description ? <p className="mt-2 max-w-xs text-sm leading-relaxed text-ink-70">{description}</p> : null}
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}

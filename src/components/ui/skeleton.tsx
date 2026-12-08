import type { ComponentProps } from "react";
import { cn } from "@/lib/utils/cn";

/** Soft shimmering placeholder block. */
export function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      aria-hidden
      className={cn(
        "animate-shimmer rounded-xl bg-[linear-gradient(90deg,rgb(10_38_35/0.05)_0%,rgb(10_38_35/0.1)_50%,rgb(10_38_35/0.05)_100%)] bg-[length:200%_100%]",
        className,
      )}
      {...props}
    />
  );
}

/** Placeholder shaped like a post card. */
export function PostCardSkeleton() {
  return (
    <div className="flex gap-4 rounded-card-sm border-2 border-hairline bg-white p-4" aria-hidden>
      <Skeleton className="size-16 shrink-0 rounded-2xl" />
      <div className="flex-1 space-y-2.5 py-1">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-2 w-full" />
      </div>
    </div>
  );
}

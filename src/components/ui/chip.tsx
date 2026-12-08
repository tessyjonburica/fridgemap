"use client";

import { Check } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils/cn";
import { FOOD_TAG_META, PASTEL_BG, isFoodTag } from "@/lib/food";
import { FoodSticker } from "@/components/stickers/stickers";

/** Toggleable pill, e.g. filters. */
export function Chip({
  selected = false,
  icon,
  className,
  children,
  ...props
}: ComponentProps<"button"> & { selected?: boolean; icon?: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        "inline-flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm transition-all duration-200 ease-soft active:scale-95",
        selected
          ? "border-deep bg-deep text-white"
          : "border-hairline bg-white text-ink-70 hover:border-deep/30 hover:text-ink",
        className,
      )}
      {...props}
    >
      {icon}
      {children}
    </button>
  );
}

/** Big tappable food tag used in the posting flow. */
export function FoodTagToggle({
  tag,
  selected = false,
  className,
  ...props
}: ComponentProps<"button"> & { tag: string; selected?: boolean }) {
  const meta = isFoodTag(tag) ? FOOD_TAG_META[tag] : { label: tag, pastel: "mint" as const };
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        "relative flex flex-col items-center gap-2 rounded-card-sm border-2 p-3 text-sm transition-all duration-200 ease-soft active:scale-95",
        selected
          ? cn("border-deep shadow-soft-sm", PASTEL_BG[meta.pastel])
          : "border-hairline bg-white hover:border-deep/30",
        className,
      )}
      {...props}
    >
      <FoodSticker tag={tag} className="size-10" />
      <span className={selected ? "text-ink" : "text-ink-70"}>{meta.label}</span>
      {selected ? (
        <span className="absolute right-2 top-2 grid size-5 animate-pop-in place-items-center rounded-full bg-deep text-white">
          <Check className="size-3" strokeWidth={3} aria-hidden />
        </span>
      ) : null}
    </button>
  );
}

/** Small, non-interactive food label shown on cards. */
export function FoodTagBadge({ tag, className }: { tag: string; className?: string }) {
  const meta = isFoodTag(tag) ? FOOD_TAG_META[tag] : { label: tag, pastel: "mint" as const };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full py-1 pl-1 pr-3 text-xs text-ink",
        PASTEL_BG[meta.pastel],
        className,
      )}
    >
      <span className="grid size-5 place-items-center rounded-full bg-white/70">
        <FoodSticker tag={tag} className="size-4" />
      </span>
      {meta.label}
    </span>
  );
}

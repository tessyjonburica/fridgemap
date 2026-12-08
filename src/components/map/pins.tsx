"use client";

import { cn } from "@/lib/utils/cn";
import { FoodSticker, FridgeSticker } from "@/components/stickers/stickers";

export type PinTone = "fresh" | "active" | "soon";

const toneRing: Record<PinTone, string> = {
  fresh: "bg-accent",
  active: "bg-[#A8E3A1]",
  soon: "bg-[#F7C948]",
};

/** Sticker-style teardrop pin for a food post. */
export function PostPin({
  tag,
  tone,
  selected,
  count,
  label,
  onClick,
}: {
  tag: string;
  tone: PinTone;
  selected: boolean;
  count: number;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      aria-label={label}
      aria-pressed={selected}
      className={cn(
        "group relative flex flex-col items-center transition-transform duration-300 ease-out-soft focus-visible:outline-none",
        selected ? "z-10 scale-125" : "hover:scale-110",
      )}
      style={{ transformOrigin: "50% 100%" }}
    >
      {tone === "fresh" ? (
        <span className="absolute left-1/2 top-[18px] size-10 -translate-x-1/2 -translate-y-1/2 animate-pulse-ring rounded-full bg-accent/60" aria-hidden />
      ) : null}
      <span
        className={cn(
          "relative grid size-11 place-items-center rounded-full border-[3px] border-ink shadow-soft group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-accent",
          selected ? "bg-white" : toneRing[tone],
        )}
      >
        <span className="grid size-8 place-items-center rounded-full bg-white">
          <FoodSticker tag={tag} className="size-6" />
        </span>
        {count > 0 ? (
          <span className="absolute -right-2 -top-1.5 min-w-5 rounded-full border-2 border-ink bg-white px-1 text-center text-[10px] leading-4 text-ink tabular-nums">
            {count}
          </span>
        ) : null}
      </span>
      <span className="-mt-[3px] h-0 w-0 border-x-[7px] border-t-[10px] border-x-transparent border-t-ink" aria-hidden />
    </button>
  );
}

/** Smaller square pin for a spot (community fridge, food bank…). */
export function SpotPin({
  selected,
  label,
  onClick,
}: {
  selected: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      aria-label={label}
      aria-pressed={selected}
      className={cn(
        "grid size-9 place-items-center rounded-xl border-[3px] border-ink bg-sky shadow-soft transition-transform duration-300 ease-out-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        selected ? "z-10 scale-125 bg-white" : "hover:scale-110",
      )}
    >
      <FridgeSticker className="size-6" />
    </button>
  );
}

/** Pulsing blue-green dot for "you are here". */
export function UserDot() {
  return (
    <span className="relative flex size-5" aria-label="Your location" role="img">
      <span className="absolute inline-flex size-full animate-pulse-ring rounded-full bg-[#4F8EF7]/50" />
      <span className="relative inline-flex size-5 rounded-full border-[3px] border-white bg-[#4F8EF7] shadow-soft" />
    </span>
  );
}

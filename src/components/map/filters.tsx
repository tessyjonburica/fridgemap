"use client";

import { Chip } from "@/components/ui/chip";
import { FoodSticker, FridgeSticker } from "@/components/stickers/stickers";

export type FilterId = "all" | "ending" | "cooked" | "bakery" | "produce" | "groceries" | "drinks" | "spots";

/** Food tags each filter matches (null = no tag filter). */
export const FILTER_TAGS: Record<FilterId, string[] | null> = {
  all: null,
  ending: null,
  spots: null,
  cooked: ["cooked_meal", "rice", "soup_stew"],
  bakery: ["bread", "pastries", "snacks"],
  produce: ["fruit", "vegetables"],
  groceries: ["groceries", "baby_food"],
  drinks: ["drinks"],
};

const FILTERS: { id: FilterId; label: string; icon?: string }[] = [
  { id: "all", label: "All food" },
  { id: "ending", label: "Ending soon" },
  { id: "cooked", label: "Cooked meals", icon: "cooked_meal" },
  { id: "bakery", label: "Bread & snacks", icon: "bread" },
  { id: "produce", label: "Fruit & veg", icon: "fruit" },
  { id: "groceries", label: "Groceries", icon: "groceries" },
  { id: "drinks", label: "Drinks", icon: "drinks" },
  { id: "spots", label: "Spots" },
];

export function Filters({ value, onChange }: { value: FilterId; onChange: (f: FilterId) => void }) {
  return (
    <div
      className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      role="toolbar"
      aria-label="Filter food"
    >
      {FILTERS.map((f) => (
        <Chip
          key={f.id}
          selected={value === f.id}
          onClick={() => onChange(f.id)}
          className="h-9 px-3.5"
          icon={
            f.id === "spots" ? (
              <FridgeSticker className="size-4" />
            ) : f.icon ? (
              <FoodSticker tag={f.icon} className="size-4" />
            ) : undefined
          }
        >
          {f.label}
        </Chip>
      ))}
    </div>
  );
}

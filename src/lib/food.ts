// Food tags: one source of truth for labels, colours and stickers.
// Must match public.allowed_food_tags() in the database.

export const FOOD_TAGS = [
  "rice",
  "bread",
  "cooked_meal",
  "soup_stew",
  "pastries",
  "snacks",
  "fruit",
  "vegetables",
  "drinks",
  "groceries",
  "baby_food",
  "other",
] as const;

export type FoodTag = (typeof FOOD_TAGS)[number];

export type Pastel = "mint" | "butter" | "sky" | "blush" | "peach" | "aqua";

export const FOOD_TAG_META: Record<FoodTag, { label: string; pastel: Pastel }> = {
  rice: { label: "Rice", pastel: "butter" },
  bread: { label: "Bread", pastel: "peach" },
  cooked_meal: { label: "Cooked meal", pastel: "blush" },
  soup_stew: { label: "Soup & stew", pastel: "peach" },
  pastries: { label: "Pastries", pastel: "butter" },
  snacks: { label: "Snacks", pastel: "sky" },
  fruit: { label: "Fruit", pastel: "mint" },
  vegetables: { label: "Vegetables", pastel: "mint" },
  drinks: { label: "Drinks", pastel: "sky" },
  groceries: { label: "Groceries", pastel: "aqua" },
  baby_food: { label: "Baby food", pastel: "blush" },
  other: { label: "Other", pastel: "aqua" },
};

/** Tailwind background class for each pastel (kept literal so Tailwind sees them). */
export const PASTEL_BG: Record<Pastel, string> = {
  mint: "bg-mint",
  butter: "bg-butter",
  sky: "bg-sky",
  blush: "bg-blush",
  peach: "bg-peach",
  aqua: "bg-aqua",
};

export function isFoodTag(value: string): value is FoodTag {
  return (FOOD_TAGS as readonly string[]).includes(value);
}

/** The pastel for a post: taken from its first recognised tag. */
export function pastelForTags(tags: readonly string[]): Pastel {
  const first = tags.find(isFoodTag);
  return first ? FOOD_TAG_META[first].pastel : "mint";
}

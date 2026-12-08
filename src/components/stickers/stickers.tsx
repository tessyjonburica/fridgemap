// Original flat "sticker" illustrations: bold fills, ink outline, slightly quirky.
// All use a 64×64 viewBox. Decorative by default (aria-hidden).

import type { SVGProps } from "react";
import type { FoodTag } from "@/lib/food";

const INK = "#0A2623";
const S = { stroke: INK, strokeWidth: 3, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

type StickerProps = SVGProps<SVGSVGElement> & { title?: string };

function Svg({ title, children, ...props }: StickerProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      {...props}
    >
      {title ? <title>{title}</title> : null}
      {children}
    </svg>
  );
}

export function RiceSticker(p: StickerProps) {
  return (
    <Svg {...p}>
      <path d="M10 32h44c0 13-10 22-22 22S10 45 10 32Z" fill="#F4F1E8" {...S} />
      <path d="M8 32h48" {...S} />
      <path d="M14 32c0-9 8-15 18-15s18 6 18 15" fill="#FFFFFF" {...S} />
      <path d="M22 24l2 2M30 21l1 2M38 23l-1 2M26 28l1 1M35 28l1 1M43 27l1 1" {...S} strokeWidth={2.5} />
      <path d="M44 10 34 26M50 12 38 27" stroke="#C89B6D" strokeWidth={3.5} strokeLinecap="round" />
    </Svg>
  );
}

export function BreadSticker(p: StickerProps) {
  return (
    <Svg {...p}>
      <path d="M12 30c0-8 9-14 20-14s20 6 20 14c0 3-2 4-4 4v14a4 4 0 0 1-4 4H20a4 4 0 0 1-4-4V34c-2 0-4-1-4-4Z" fill="#E9A65A" {...S} />
      <path d="M24 26c2 2 3 4 3 7M33 24c2 2 3 5 3 8M42 26c1 2 2 4 2 6" {...S} stroke="#B86E2B" />
    </Svg>
  );
}

export function CookedMealSticker(p: StickerProps) {
  return (
    <Svg {...p}>
      <ellipse cx="32" cy="40" rx="24" ry="12" fill="#FFFFFF" {...S} />
      <ellipse cx="32" cy="38" rx="17" ry="7" fill="#F28B30" {...S} />
      <path d="M38 32c4-3 9-2 10 2-3 3-7 4-11 2" fill="#C2552B" {...S} />
      <circle cx="25" cy="36" r="2" fill="#7AD371" />
      <circle cx="30" cy="40" r="2" fill="#7AD371" />
      <path d="M24 18c0-3 3-3 3-6M32 20c0-4 3-4 3-8M40 18c0-3 3-3 3-6" {...S} strokeWidth={2.5} stroke="#8FA3A1" />
    </Svg>
  );
}

export function SoupSticker(p: StickerProps) {
  return (
    <Svg {...p}>
      <path d="M8 30h48c0 12-10 22-24 22S8 42 8 30Z" fill="#E86A4A" {...S} />
      <path d="M8 30h48" {...S} />
      <ellipse cx="32" cy="30" rx="22" ry="5" fill="#C9472C" {...S} />
      <circle cx="26" cy="29" r="2.5" fill="#7AD371" />
      <circle cx="37" cy="30" r="2" fill="#F7B538" />
      <path d="M46 26 58 12" {...S} strokeWidth={4} stroke="#C89B6D" />
    </Svg>
  );
}

export function PastrySticker(p: StickerProps) {
  return (
    <Svg {...p}>
      <path d="M8 40c4-14 16-22 24-22s20 8 24 22c-6 4-14 6-24 6S14 44 8 40Z" fill="#F2B95E" {...S} />
      <path d="M20 26c3 6 3 12 2 18M32 20v26M44 26c-3 6-3 12-2 18" {...S} stroke="#B86E2B" />
    </Svg>
  );
}

export function SnackSticker(p: StickerProps) {
  return (
    <Svg {...p}>
      <path d="M18 10h28l-3 8 3 8-3 8 3 8-3 8 3 4H18l3-4-3-8 3-8-3-8 3-8Z" fill="#4F8EF7" {...S} />
      <rect x="23" y="22" width="18" height="18" rx="9" fill="#F7B538" {...S} />
      <path d="M28 31h8" {...S} />
    </Svg>
  );
}

export function FruitSticker(p: StickerProps) {
  return (
    <Svg {...p}>
      <path d="M32 20c-6-5-20-2-20 12 0 12 8 22 14 22 3 0 4-2 6-2s3 2 6 2c6 0 14-10 14-22 0-14-14-17-20-12Z" fill="#E8453C" {...S} />
      <path d="M32 20c0-5 2-9 5-11" {...S} />
      <path d="M34 14c4-6 12-6 14-3-3 5-9 6-14 3Z" fill="#7AD371" {...S} />
      <path d="M20 30c1-4 4-6 7-6" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" />
    </Svg>
  );
}

export function VegetableSticker(p: StickerProps) {
  return (
    <Svg {...p}>
      <path d="M34 22 14 54c-2 3 1 5 4 3l30-22c4-3 3-9-1-12-4-3-10-4-13-1Z" fill="#F28B30" {...S} />
      <path d="M24 40l5 3M30 32l5 3M19 48l4 2" {...S} strokeWidth={2.5} />
      <path d="M40 20c0-6 3-10 7-12M42 22c4-4 10-5 13-3M38 18c-2-5-1-10 2-12" stroke="#2F9E44" strokeWidth={3.5} strokeLinecap="round" />
    </Svg>
  );
}

export function DrinkSticker(p: StickerProps) {
  return (
    <Svg {...p}>
      <path d="M18 18h28l-4 36a4 4 0 0 1-4 4H26a4 4 0 0 1-4-4Z" fill="#DCEBFC" {...S} />
      <path d="M20 30h24l-2 24a4 4 0 0 1-4 4H26a4 4 0 0 1-4-4Z" fill="#4FC3F7" {...S} />
      <path d="M36 18 42 6h6" {...S} />
      <circle cx="28" cy="40" r="2" fill="#FFFFFF" />
      <circle cx="34" cy="46" r="1.5" fill="#FFFFFF" />
    </Svg>
  );
}

export function GrocerySticker(p: StickerProps) {
  return (
    <Svg {...p}>
      <path d="M14 24h36l-3 30H17Z" fill="#C89B6D" {...S} />
      <path d="M24 24c0-6 3-10 8-10s8 4 8 10" {...S} />
      <path d="M22 18c-2-4 0-8 4-9 1 4-1 8-4 9Z" fill="#7AD371" {...S} />
      <circle cx="40" cy="16" r="6" fill="#E8453C" {...S} />
      <path d="M21 36h22" {...S} strokeWidth={2.5} />
    </Svg>
  );
}

export function BabyFoodSticker(p: StickerProps) {
  return (
    <Svg {...p}>
      <rect x="18" y="20" width="28" height="34" rx="8" fill="#FFFFFF" {...S} />
      <rect x="20" y="12" width="24" height="10" rx="4" fill="#FF8FAB" {...S} />
      <path d="M26 36c2 3 10 3 12 0" {...S} />
      <circle cx="27" cy="31" r="1.8" fill={INK} />
      <circle cx="37" cy="31" r="1.8" fill={INK} />
      <circle cx="24" cy="38" r="2" fill="#FFB3C1" />
      <circle cx="40" cy="38" r="2" fill="#FFB3C1" />
    </Svg>
  );
}

export function OtherFoodSticker(p: StickerProps) {
  return (
    <Svg {...p}>
      <path d="M10 26h44v6a22 22 0 0 1-44 0Z" fill="#7AD371" {...S} />
      <path d="M8 26h48" {...S} />
      <path d="M26 18c0-4 4-4 4-8M36 18c0-4 4-4 4-8" {...S} strokeWidth={2.5} stroke="#8FA3A1" />
      <path d="M24 38c3 3 13 3 16 0" {...S} />
    </Svg>
  );
}

/* ---------- Non-food stickers ---------- */

export function FridgeSticker(p: StickerProps) {
  return (
    <Svg {...p}>
      <rect x="16" y="6" width="32" height="52" rx="6" fill="#FFFFFF" {...S} />
      <path d="M16 26h32" {...S} />
      <path d="M22 13v7M22 32v10" {...S} strokeWidth={3.5} />
      <circle cx="38" cy="16" r="3" fill="#7AD371" {...S} strokeWidth={2} />
      <path d="M34 40c2 2 6 2 8 0" {...S} strokeWidth={2.5} />
      <circle cx="35" cy="35" r="1.6" fill={INK} />
      <circle cx="41" cy="35" r="1.6" fill={INK} />
    </Svg>
  );
}

export function PinSticker(p: StickerProps) {
  return (
    <Svg {...p}>
      <path d="M32 58S12 38 12 25a20 20 0 0 1 40 0c0 13-20 33-20 33Z" fill="#7AD371" {...S} />
      <circle cx="32" cy="25" r="8" fill="#FFFFFF" {...S} />
    </Svg>
  );
}

export function HeartSticker(p: StickerProps) {
  return (
    <Svg {...p}>
      <path d="M32 54S8 40 8 24a12 12 0 0 1 24-4 12 12 0 0 1 24 4c0 16-24 30-24 30Z" fill="#FF8FAB" {...S} />
      <path d="M18 22c1-3 3-5 6-5" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" />
    </Svg>
  );
}

export function SparkleSticker(p: StickerProps) {
  return (
    <Svg {...p}>
      <path d="M32 6c2 14 6 18 20 20-14 2-18 6-20 20-2-14-6-18-20-20 14-2 18-6 20-20Z" fill="#F7B538" {...S} />
      <path d="M50 42c1 5 2 6 7 7-5 1-6 2-7 7-1-5-2-6-7-7 5-1 6-2 7-7Z" fill="#7AD371" {...S} strokeWidth={2} />
    </Svg>
  );
}

export function BoltSticker(p: StickerProps) {
  return (
    <Svg {...p}>
      <path d="M36 4 10 36h18l-6 24 30-34H34Z" fill="#7AD371" />
    </Svg>
  );
}

/** Friendly blob character with googly eyes — used in empty states. */
export function BlobBuddy({ mood = "happy", ...p }: StickerProps & { mood?: "happy" | "sleepy" | "curious" }) {
  return (
    <svg viewBox="0 0 120 90" fill="none" aria-hidden="true" {...p}>
      <path d="M10 90C10 36 38 8 62 8s50 28 50 82Z" fill="#7AD371" />
      {mood === "sleepy" ? (
        <>
          <path d="M40 46c4 4 10 4 14 0M68 46c4 4 10 4 14 0" stroke={INK} strokeWidth={4} strokeLinecap="round" />
          <path d="M54 66c4 2 10 2 14 0" stroke={INK} strokeWidth={4} strokeLinecap="round" />
        </>
      ) : (
        <>
          <ellipse cx="47" cy="44" rx="11" ry="13" fill="#FFFFFF" />
          <ellipse cx="75" cy="44" rx="11" ry="13" fill="#FFFFFF" />
          <circle cx={mood === "curious" ? 52 : 50} cy={mood === "curious" ? 42 : 47} r="5" fill={INK} />
          <circle cx={mood === "curious" ? 80 : 77} cy={mood === "curious" ? 42 : 47} r="5" fill={INK} />
          <path d="M52 68c5 4 13 4 18 0" stroke={INK} strokeWidth={4} strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

export const FOOD_STICKERS: Record<FoodTag, (p: StickerProps) => React.JSX.Element> = {
  rice: RiceSticker,
  bread: BreadSticker,
  cooked_meal: CookedMealSticker,
  soup_stew: SoupSticker,
  pastries: PastrySticker,
  snacks: SnackSticker,
  fruit: FruitSticker,
  vegetables: VegetableSticker,
  drinks: DrinkSticker,
  groceries: GrocerySticker,
  baby_food: BabyFoodSticker,
  other: OtherFoodSticker,
};

/** Sticker for a food tag; unknown tags fall back to the generic bowl. */
export function FoodSticker({ tag, ...p }: StickerProps & { tag: string }) {
  const Cmp = FOOD_STICKERS[tag as FoodTag] ?? OtherFoodSticker;
  return <Cmp {...p} />;
}

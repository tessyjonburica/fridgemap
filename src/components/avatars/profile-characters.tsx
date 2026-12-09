// Original animated profile characters ("fridge friends"), drawn in the same sticker
// style as the food stickers: ink outline, flat fill, 64×64 viewBox, pastel circle.
// Motion is CSS only (transform/opacity, see `.pc-*` in globals.css) and stops under
// prefers-reduced-motion.

import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

const INK = "#0A2623";
const S = { stroke: INK, strokeWidth: 3, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

function Eyes({ a, b, y, light = false }: { a: number; b: number; y: number; light?: boolean }) {
  if (light) {
    return (
      <g className="pc-eyes">
        <ellipse cx={a} cy={y} rx={3.6} ry={4.2} fill="#fff" stroke={INK} strokeWidth={2} />
        <ellipse cx={b} cy={y} rx={3.6} ry={4.2} fill="#fff" stroke={INK} strokeWidth={2} />
        <circle cx={a + 0.6} cy={y + 0.8} r={1.8} fill={INK} />
        <circle cx={b + 0.6} cy={y + 0.8} r={1.8} fill={INK} />
      </g>
    );
  }
  return (
    <g className="pc-eyes">
      <ellipse cx={a} cy={y} rx={2.6} ry={3.2} fill={INK} />
      <ellipse cx={b} cy={y} rx={2.6} ry={3.2} fill={INK} />
      <circle cx={a + 0.9} cy={y - 1.1} r={0.9} fill="#fff" />
      <circle cx={b + 0.9} cy={y - 1.1} r={0.9} fill="#fff" />
    </g>
  );
}

function Smile({ x, y, w = 8, color = INK }: { x: number; y: number; w?: number; color?: string }) {
  return (
    <path
      d={`M${x} ${y}c${w / 4} ${w / 4} ${(w * 3) / 4} ${w / 4} ${w} 0`}
      stroke={color}
      strokeWidth={2.6}
      strokeLinecap="round"
    />
  );
}

function Blush({ a, b, y }: { a: number; b: number; y: number }) {
  return (
    <>
      <ellipse cx={a} cy={y} rx={3} ry={1.8} fill="#FF8FAB" opacity={0.6} />
      <ellipse cx={b} cy={y} rx={3} ry={1.8} fill="#FF8FAB" opacity={0.6} />
    </>
  );
}

function Straw({ d, color }: { d: string; color: string }) {
  return (
    <g className="pc-sway">
      <path d={d} stroke={INK} strokeWidth={6.5} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

type Motion = "bob" | "wiggle" | "squash";

export type ProfileCharacter = {
  id: string;
  name: string;
  line: string;
  bg: string;
  motion: Motion;
  art: ReactNode;
};

export const PROFILE_CHARACTERS: readonly ProfileCharacter[] = [
  {
    id: "jollof",
    name: "Jollof Jo",
    line: "A pot that is always ready for the party.",
    bg: "#FAF2D6",
    motion: "bob",
    art: (
      <>
        <g className="pc-steam">
          <path d="M26 15c-2-3 2-5 0-8M38 15c-2-3 2-5 0-8" stroke="#8FA3A1" strokeWidth={2.5} strokeLinecap="round" />
        </g>
        <path d="M16 28c2-8 9-12 16-12s14 4 16 12Z" fill="#F28B30" {...S} />
        <path d="M25 22l1 1M32 20v1M39 22l-1 1M29 25h1M36 25h1" stroke="#fff" strokeWidth={2} strokeLinecap="round" />
        <path d="M12 32H8v6h5M52 32h4v6h-5" {...S} />
        <path d="M12 28h40v16a10 10 0 0 1-10 10H22a10 10 0 0 1-10-10Z" fill="#E86A4A" {...S} />
        <path d="M10 28h44" {...S} />
        <Eyes a={25} b={39} y={39} />
        <Blush a={20} b={44} y={44} />
        <Smile x={28} y={45} />
      </>
    ),
  },
  {
    id: "puff",
    name: "Puff",
    line: "Sugar-dusted and very bouncy.",
    bg: "#FDE8DC",
    motion: "squash",
    art: (
      <>
        <circle cx={32} cy={36} r={20} fill="#E9A65A" {...S} />
        <path d="M19 30c2-5 6-8 11-8" stroke="#fff" strokeWidth={3} strokeLinecap="round" opacity={0.7} />
        <g fill="#fff">
          <circle cx={24} cy={24} r={1.3} />
          <circle cx={40} cy={22} r={1.3} />
          <circle cx={46} cy={32} r={1.3} />
          <circle cx={20} cy={46} r={1.3} />
          <circle cx={44} cy={48} r={1.3} />
        </g>
        <g fill="#C4782F">
          <circle cx={34} cy={20} r={1.6} />
          <circle cx={48} cy={40} r={1.6} />
          <circle cx={18} cy={38} r={1.6} />
        </g>
        <Eyes a={26} b={38} y={35} />
        <Blush a={21} b={43} y={41} />
        <path d="M28 41c1 4 7 4 8 0Z" fill={INK} stroke={INK} strokeWidth={1.5} strokeLinejoin="round" />
      </>
    ),
  },
  {
    id: "dodo",
    name: "Dodo",
    line: "A ripe plantain with a sunny attitude.",
    bg: "#E6F7E5",
    motion: "wiggle",
    art: (
      <>
        <path d="M13 15l2-6h6l-1 7" fill="#6B4A2B" {...S} />
        <path d="M10 16C8 42 28 58 56 50c2-1 2-5-1-6-19 0-31-10-33-28 0-4-12-5-12 0Z" fill="#F7C948" {...S} />
        <g fill="#8A5A2B">
          <circle cx={16} cy={26} r={1.5} />
          <circle cx={40} cy={50} r={1.7} />
          <circle cx={47} cy={49} r={1.2} />
        </g>
        <Eyes a={20} b={28} y={35} />
        <ellipse cx={17} cy={41} rx={2.6} ry={1.6} fill="#FF8FAB" opacity={0.6} />
        <Smile x={23} y={42} w={7} />
      </>
    ),
  },
  {
    id: "agege",
    name: "Agege",
    line: "Soft bread, softer heart.",
    bg: "#DCEBFC",
    motion: "bob",
    art: (
      <>
        <path
          d="M10 30c0-9 10-16 22-16s22 7 22 16c0 3-2 5-4 5v13a5 5 0 0 1-5 5H19a5 5 0 0 1-5-5V35c-2 0-4-2-4-5Z"
          fill="#E9A65A"
          {...S}
        />
        <path d="M22 21c1 2 2 3 2 5M32 18v6M42 21c-1 2-2 3-2 5" stroke="#B86E2B" strokeWidth={2.5} strokeLinecap="round" />
        <Eyes a={26} b={38} y={38} />
        <Blush a={21} b={43} y={43} />
        <Smile x={28} y={44} />
      </>
    ),
  },
  {
    id: "zobo",
    name: "Zobo",
    line: "Chilled, fizzy and a little extra.",
    bg: "#FFE9E9",
    motion: "bob",
    art: (
      <>
        <Straw d="M36 24 43 8h6" color="#7AD371" />
        <path d="M16 22h32l-4 30a4 4 0 0 1-4 4H24a4 4 0 0 1-4-4Z" fill="#B5304A" {...S} />
        <path d="M14 22h36" {...S} />
        <path d="M21 28l2 20" stroke="#fff" strokeWidth={2.5} strokeLinecap="round" opacity={0.4} />
        <g fill="#fff" opacity={0.8}>
          <circle cx={40} cy={28} r={1.3} />
          <circle cx={37} cy={31} r={1} />
        </g>
        <Eyes a={27} b={37} y={36} light />
        <Smile x={28} y={44} color="#fff" />
      </>
    ),
  },
  {
    id: "mango",
    name: "Mango",
    line: "Juicy, sweet and always in season.",
    bg: "#D9F5EE",
    motion: "bob",
    art: (
      <>
        <path d="M30 14c14-2 24 10 24 22 0 12-10 20-22 20S10 50 10 38c0-10 6-12 10-14 4-2 4-9 10-10Z" fill="#F7B538" {...S} />
        <path d="M42 20c6 3 10 9 11 16-6-3-10-8-11-16Z" fill="#F28B30" opacity={0.75} />
        <path d="M30 14l1-5" {...S} />
        <g className="pc-sway">
          <path d="M31 10c4-6 12-6 16-3-4 5-11 6-16 3Z" fill="#7AD371" {...S} />
        </g>
        <Eyes a={25} b={37} y={36} />
        <Blush a={20} b={42} y={42} />
        <Smile x={27} y={43} />
      </>
    ),
  },
  {
    id: "rodo",
    name: "Rodo",
    line: "Small pepper, big personality.",
    bg: "#FAF2D6",
    motion: "wiggle",
    art: (
      <>
        <path d="M32 21c0-5 2-9 7-11" stroke="#3F8F3A" strokeWidth={3.5} strokeLinecap="round" />
        <path d="M14 31c0-6 6-10 12-9 3-3 9-3 12 0 6-1 12 3 12 9 0 12-8 24-18 24S14 43 14 31Z" fill="#E2412F" {...S} />
        <path d="M23 23c3-3 6-3 9-2 3-1 6-1 9 2-3 2-6 2-9 1-3 1-6 1-9-1Z" fill="#5DBB55" {...S} strokeWidth={2.5} />
        <path d="M21 32c-1 6 0 11 2 15M43 32c1 6 0 11-2 15" stroke="#B52A1D" strokeWidth={2} strokeLinecap="round" />
        <Eyes a={27} b={37} y={35} />
        <path d="M28 42c2 3 7 3 9-1" stroke={INK} strokeWidth={2.6} strokeLinecap="round" />
      </>
    ),
  },
  {
    id: "chilly",
    name: "Chilly",
    line: "The FridgeMap fridge, now with feelings.",
    bg: "#DCEBFC",
    motion: "bob",
    art: (
      <>
        <path d="M23 56v3M41 56v3" {...S} />
        <rect x={16} y={8} width={32} height={48} rx={7} fill="#7AD371" {...S} />
        <path d="M16 26h32" {...S} />
        <path d="M22 14v6M22 32v9" stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
        <path
          d="M39 14c-1.6-2-4.5-.6-3.6 1.7.6 1.5 3.6 3.6 3.6 3.6s3-2.1 3.6-3.6c.9-2.3-2-3.7-3.6-1.7Z"
          fill="#FF8FAB"
          stroke={INK}
          strokeWidth={1.8}
          strokeLinejoin="round"
        />
        <Eyes a={31} b={41} y={37} />
        <Smile x={32} y={44} />
      </>
    ),
  },
  {
    id: "akara",
    name: "Akara",
    line: "Crunchy outside, fluffy inside.",
    bg: "#FAF2D6",
    motion: "squash",
    art: (
      <>
        <path
          d="M14 40c-5-5-2-13 4-14-1-7 7-11 12-8 3-5 12-5 14 1 6-1 11 5 9 11 5 4 3 12-3 13 0 6-8 9-13 6-4 4-12 3-14-2-6 1-11-3-9-7Z"
          fill="#C9772F"
          {...S}
        />
        <g fill="#8A4B1C">
          <circle cx={22} cy={29} r={1.5} />
          <circle cx={43} cy={27} r={1.5} />
          <circle cx={47} cy={44} r={1.4} />
          <circle cx={20} cy={47} r={1.4} />
        </g>
        <Eyes a={27} b={38} y={37} />
        <Blush a={22} b={43} y={43} />
        <Smile x={28} y={43} w={9} />
      </>
    ),
  },
  {
    id: "coco",
    name: "Coco",
    line: "Island vibes, straight from the beach.",
    bg: "#D9F5EE",
    motion: "bob",
    art: (
      <>
        <Straw d="M40 22 47 8" color="#FF8FAB" />
        <circle cx={32} cy={37} r={19} fill="#A86F48" {...S} />
        <g fill="#5A3825">
          <circle cx={28} cy={23} r={1.8} />
          <circle cx={35} cy={23} r={1.8} />
          <circle cx={31.5} cy={27} r={1.8} />
        </g>
        <path d="M16 33l-3-1M15 40h-3M49 36l3-1" stroke="#6B4A2B" strokeWidth={2} strokeLinecap="round" />
        <Eyes a={26} b={38} y={37} light />
        <Smile x={28} y={45} color="#fff" />
      </>
    ),
  },
  {
    id: "agbado",
    name: "Agbado",
    line: "Roasted corn from the roadside grill.",
    bg: "#FFE9E9",
    motion: "wiggle",
    art: (
      <>
        <path d="M32 9c8 0 12 10 12 22s-4 23-12 23-12-11-12-23 4-22 12-22Z" fill="#F7C948" {...S} />
        <path d="M23 20h18M22 27h20M23 41h18M28 11v9M36 11v9" stroke="#D9A21B" strokeWidth={1.8} strokeLinecap="round" />
        <path d="M26 17l2 2M38 45l-2 2" stroke="#8A4B1C" strokeWidth={2} strokeLinecap="round" />
        <path d="M32 57c-12 0-20-10-20-24 6 4 10 10 12 16" fill="#7AD371" {...S} />
        <path d="M32 57c12 0 20-10 20-24-6 4-10 10-12 16" fill="#5DBB55" {...S} />
        <Eyes a={28} b={36} y={32} />
        <Smile x={29.5} y={37} w={5} />
      </>
    ),
  },
  {
    id: "sprout",
    name: "Sprout",
    line: "Growing a little kinder every day.",
    bg: "#E6F7E5",
    motion: "bob",
    art: (
      <>
        <path d="M32 36V21" {...S} />
        <g className="pc-sway">
          <path d="M32 23c-2-8-10-10-16-8 2 7 9 10 16 8Z" fill="#7AD371" {...S} />
          <path d="M32 21c2-8 10-11 17-9-2 7-10 11-17 9Z" fill="#5DBB55" {...S} />
        </g>
        <path d="M18 38h28l-3 16a4 4 0 0 1-4 3H25a4 4 0 0 1-4-3Z" fill="#E86A4A" {...S} />
        <rect x={15} y={33} width={34} height={7} rx={3} fill="#F28B30" {...S} />
        <Eyes a={27} b={37} y={46} />
        <Smile x={28} y={51} />
      </>
    ),
  },
];

/** FNV-1a hash, so a user's character is random across users but stable on every device. */
function hash(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function characterFor(userId: string): ProfileCharacter {
  return PROFILE_CHARACTERS[hash(userId) % PROFILE_CHARACTERS.length];
}

const SIZE = {
  xs: "size-6 border-[1.5px]",
  sm: "size-8 border-2",
  md: "size-11 border-2",
  lg: "size-20 border-[2.5px] shadow-[0_2px_0_#0a2623]",
};

/**
 * The person's profile circle. Small sizes only blink (full motion on hover of a
 * `group` parent); `lg` does the full idle motion. `muted` greys it out (blocked users).
 */
export function ProfileAvatar({
  userId,
  ...rest
}: {
  userId: string;
  size?: keyof typeof SIZE;
  muted?: boolean;
  /** Accessible name; omit when the avatar sits next to a visible name. */
  label?: string;
  className?: string;
}) {
  return <CharacterAvatar character={characterFor(userId)} delay={-(hash(userId) % 40) / 10} {...rest} />;
}

/** One character in its circle. Use ProfileAvatar for a person. */
export function CharacterAvatar({
  character: c,
  size = "md",
  muted = false,
  label,
  delay = 0,
  className,
}: {
  character: ProfileCharacter;
  size?: keyof typeof SIZE;
  muted?: boolean;
  label?: string;
  /** Animation offset in seconds (negative), so a row of avatars doesn't blink in sync. */
  delay?: number;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "pc-avatar inline-grid shrink-0 place-items-center overflow-hidden rounded-full border-ink",
        size === "lg" ? "pc-full" : "pc-small",
        SIZE[size],
        muted && "opacity-60 grayscale",
        className,
      )}
      style={{ backgroundColor: c.bg, "--pc-delay": `${delay}s` } as CSSProperties}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <svg viewBox="0 0 64 64" fill="none" className="size-full" aria-hidden="true">
        <g className={`pc-body pc-${c.motion}`}>{c.art}</g>
      </svg>
    </span>
  );
}

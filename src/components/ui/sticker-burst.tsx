"use client";

import { motion, useReducedMotion } from "motion/react";
import { FoodSticker, HeartSticker, SparkleSticker } from "@/components/stickers/stickers";

const PIECES = [
  { kind: "heart" },
  { kind: "food", tag: "bread" },
  { kind: "sparkle" },
  { kind: "food", tag: "fruit" },
  { kind: "heart" },
  { kind: "food", tag: "rice" },
  { kind: "sparkle" },
  { kind: "food", tag: "pastry" },
] as const;

/** A one-off burst of stickers from the centre of its parent (the "All gone" thank-you). */
export function StickerBurst({ className }: { className?: string }) {
  const reduce = useReducedMotion();
  if (reduce) return null;
  return (
    <div className={className ?? "pointer-events-none absolute inset-0 overflow-visible"} aria-hidden>
      {PIECES.map((p, i) => {
        const angle = (i / PIECES.length) * Math.PI * 2 - Math.PI / 2;
        const dist = 90 + (i % 3) * 22;
        return (
          <motion.span
            key={i}
            className="absolute left-1/2 top-1/2 -ml-5 -mt-5 block size-10"
            initial={{ x: 0, y: 0, scale: 0.2, opacity: 0, rotate: 0 }}
            animate={{
              x: Math.cos(angle) * dist,
              y: Math.sin(angle) * dist,
              scale: [0.2, 1.15, 1],
              opacity: [0, 1, 1, 0],
              rotate: (i % 2 ? 1 : -1) * 25,
            }}
            transition={{ duration: 1.3, ease: [0.16, 1, 0.3, 1], times: [0, 0.3, 1] }}
          >
            {p.kind === "heart" ? (
              <HeartSticker className="size-full" />
            ) : p.kind === "sparkle" ? (
              <SparkleSticker className="size-full" />
            ) : (
              <FoodSticker tag={p.tag} className="size-full" />
            )}
          </motion.span>
        );
      })}
    </div>
  );
}

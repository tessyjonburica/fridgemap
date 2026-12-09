"use client";

import {
  animate,
  motion,
  useDragControls,
  useMotionValue,
  useReducedMotion,
  type MotionValue,
  type PanInfo,
} from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils/cn";
import { useMediaQuery } from "@/hooks/use-media-query";

export type SheetSnap = "peek" | "half" | "full";

const PEEK_PX = 148;
const SPRING = { type: "spring" as const, stiffness: 380, damping: 38, mass: 0.9 };

/**
 * Map companion panel.
 * - Mobile: a bottom sheet you can drag between peek / half / full.
 * - Desktop (md+): a floating side panel on the left.
 */
export function Sheet({
  header,
  children,
  snap: controlledSnap,
  onSnapChange,
  className,
  label = "Food near you",
}: {
  header: ReactNode;
  children: ReactNode;
  snap?: SheetSnap;
  onSnapChange?: (snap: SheetSnap) => void;
  className?: string;
  label?: string;
}) {
  const isDesktop = useMediaQuery("(min-width: 768px)");

  if (isDesktop) {
    return (
      <aside
        aria-label={label}
        className={cn(
          "pointer-events-auto absolute bottom-4 left-4 top-4 z-20 flex w-[400px] flex-col overflow-hidden rounded-card border-2 border-hairline bg-paper shadow-soft-lg lg:w-[420px]",
          className,
        )}
      >
        <div className="shrink-0 border-b border-hairline px-5 pb-4 pt-5">{header}</div>
        <div data-sheet-scroll className="flex-1 overflow-y-auto overscroll-contain px-4 py-4">{children}</div>
      </aside>
    );
  }

  return (
    <BottomSheet
      header={header}
      snap={controlledSnap}
      onSnapChange={onSnapChange}
      className={className}
      label={label}
    >
      {children}
    </BottomSheet>
  );
}

function BottomSheet({
  header,
  children,
  snap: controlledSnap,
  onSnapChange,
  className,
  label,
}: {
  header: ReactNode;
  children: ReactNode;
  snap?: SheetSnap;
  onSnapChange?: (snap: SheetSnap) => void;
  className?: string;
  label: string;
}) {
  const reduce = useReducedMotion();
  const controls = useDragControls();
  // Before hydration the sheet sits at "half" (46% of the 92dvh sheet) with CSS
  // units, so the list header shows on first paint instead of after the JS loads.
  const y = useMotionValue<number | string>("46dvh");
  const [height, setHeight] = useState(0);
  const [internalSnap, setInternalSnap] = useState<SheetSnap>("half");
  const snap = controlledSnap ?? internalSnap;
  const ready = useRef(false);

  // Sheet is 92% of the viewport tall; snaps are offsets from the top of that.
  useLayoutEffect(() => {
    const measure = () => setHeight(Math.round(window.innerHeight * 0.92));
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  const offsetFor = useCallback(
    (s: SheetSnap) => {
      if (s === "full") return 0;
      if (s === "half") return Math.round(height * 0.5);
      return Math.max(0, height - PEEK_PX);
    },
    [height],
  );

  useEffect(() => {
    if (!height) return;
    const target = offsetFor(snap);
    if (!ready.current || reduce) {
      y.set(target);
      ready.current = true;
    } else {
      animate(y as MotionValue<number>, target, SPRING);
    }
  }, [snap, height, offsetFor, reduce, y]);

  const setSnap = (s: SheetSnap) => {
    if (controlledSnap === undefined) setInternalSnap(s);
    onSnapChange?.(s);
    // Re-animate even if the snap didn't change (e.g. small drag released).
    if (s === snap) animate(y as MotionValue<number>, offsetFor(s), SPRING);
  };

  const onDragEnd = (_: unknown, info: PanInfo) => {
    const current = Number(y.get());
    const projected = current + info.velocity.y * 0.2;
    const options: SheetSnap[] = ["full", "half", "peek"];
    const nearest = options.reduce((best, s) =>
      Math.abs(offsetFor(s) - projected) < Math.abs(offsetFor(best) - projected) ? s : best,
    );
    setSnap(nearest);
  };

  const cycle = () => setSnap(snap === "peek" ? "half" : snap === "half" ? "full" : "peek");

  return (
    <motion.section
      aria-label={label}
      className={cn(
        "pointer-events-auto fixed inset-x-0 bottom-0 z-30 flex flex-col rounded-t-[28px] border-2 border-b-0 border-hairline bg-paper shadow-soft-xl",
        className,
      )}
      style={{ y, height: height || "92dvh", touchAction: "none" }}
      drag="y"
      dragListener={false}
      dragControls={controls}
      dragConstraints={{ top: 0, bottom: Math.max(0, height - PEEK_PX) }}
      dragElastic={{ top: 0.05, bottom: 0.15 }}
      dragMomentum={false}
      onDragEnd={onDragEnd}
    >
      <div
        className="shrink-0 cursor-grab touch-none px-5 pb-3 pt-2 active:cursor-grabbing"
        onPointerDown={(e) => controls.start(e)}
      >
        <button
          type="button"
          onClick={cycle}
          className="mx-auto mb-3 block h-6 w-16 rounded-full focus-visible:outline-2 focus-visible:outline-deep"
          aria-label={snap === "full" ? "Collapse list" : "Expand list"}
        >
          <span className="mx-auto block h-1.5 w-12 rounded-full bg-ink/15" />
        </button>
        {header}
      </div>
      <div
        data-sheet-scroll
        className="flex-1 overflow-y-auto overscroll-contain px-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
        style={{ touchAction: "pan-y" }}
      >
        {children}
      </div>
    </motion.section>
  );
}

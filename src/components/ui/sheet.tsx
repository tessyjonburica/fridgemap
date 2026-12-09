"use client";

import { animate, motion, useMotionValue, useReducedMotion, type MotionValue } from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils/cn";
import { useMediaQuery } from "@/hooks/use-media-query";

export type SheetSnap = "peek" | "half" | "full";

const PEEK_PX = 148;
/** Sheet height as a share of the viewport when fully open. */
const SHEET_VH = 0.92;
/** Finger travel (px) before we decide whether a touch is a drag, a scroll or a tap. */
const SLOP = 6;
/** Release speed (px/ms) that counts as a flick. */
const FLICK = 0.4;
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
  // Before hydration the sheet sits at "half" with CSS units, so the list header
  // shows on first paint instead of after the JS loads.
  const y = useMotionValue<number | string>("46dvh");
  const [height, setHeight] = useState(0);
  const [internalSnap, setInternalSnap] = useState<SheetSnap>("half");
  const [dragging, setDragging] = useState(false);
  const snap = controlledSnap ?? internalSnap;
  const sheetRef = useRef<HTMLElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const ready = useRef(false);
  const anim = useRef<ReturnType<typeof animate> | null>(null);
  // Set while a finger is moving the sheet, so the tap that ends it isn't a click.
  const suppressClick = useRef(false);

  // The sheet is a fixed share of the viewport; snaps are offsets from its top.
  // Ignore tiny height changes (Android's toolbar showing/hiding) so it doesn't jump.
  useLayoutEffect(() => {
    const measure = () => {
      const next = Math.round(window.innerHeight * SHEET_VH);
      setHeight((h) => (Math.abs(h - next) < 2 ? h : next));
    };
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

  const slideTo = useCallback(
    (target: number, velocity = 0) => {
      anim.current?.stop();
      if (reduce) {
        y.set(target);
        return;
      }
      anim.current = animate(y as MotionValue<number>, target, { ...SPRING, velocity });
    },
    [reduce, y],
  );

  useEffect(() => {
    if (!height) return;
    const target = offsetFor(snap);
    if (!ready.current) {
      y.set(target);
      ready.current = true;
    } else {
      slideTo(target);
    }
  }, [snap, height, offsetFor, slideTo, y]);

  const snapRef = useRef(snap);

  const setSnap = useCallback(
    (s: SheetSnap, velocity = 0) => {
      if (controlledSnap === undefined) setInternalSnap(s);
      onSnapChange?.(s);
      // Always animate: the snap may be unchanged (a short drag let go) and the
      // effect above won't re-run then.
      slideTo(offsetFor(s), velocity);
    },
    [controlledSnap, onSnapChange, slideTo, offsetFor],
  );

  // Touch handling. Native touch listeners (not pointer events) so that once a
  // gesture starts as a list scroll we can still take it over when the list is at
  // the top and the finger pulls down, and so preventDefault stops the browser's
  // own pull-to-refresh / overscroll while the sheet moves.
  const setSnapRef = useRef(setSnap);
  const offsetForRef = useRef(offsetFor);
  useLayoutEffect(() => {
    snapRef.current = snap;
    setSnapRef.current = setSnap;
    offsetForRef.current = offsetFor;
  });

  useEffect(() => {
    const el = sheetRef.current;
    if (!el || !height) return;
    const max = offsetForRef.current("peek");

    type Gesture = {
      id: number;
      startX: number;
      startY: number;
      startOffset: number;
      inList: boolean;
      mode: "pending" | "sheet" | "native";
      samples: { t: number; y: number }[];
    };
    let g: Gesture | null = null;

    const current = () => {
      const v = y.get();
      return typeof v === "number" ? v : offsetForRef.current(snapRef.current);
    };

    const onStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) {
        g = null;
        return;
      }
      const t = e.touches[0];
      const target = e.target as Element | null;
      anim.current?.stop();
      g = {
        id: t.identifier,
        startX: t.clientX,
        startY: t.clientY,
        startOffset: current(),
        inList: !!(target && scrollRef.current?.contains(target)),
        mode: "pending",
        samples: [{ t: e.timeStamp, y: t.clientY }],
      };
    };

    const onMove = (e: TouchEvent) => {
      if (!g) return;
      const t = Array.from(e.touches).find((x) => x.identifier === g!.id);
      if (!t) return;
      const dx = t.clientX - g.startX;
      const dy = t.clientY - g.startY;

      if (g.mode === "pending") {
        if (Math.abs(dx) < SLOP && Math.abs(dy) < SLOP) return;
        if (Math.abs(dx) > Math.abs(dy)) {
          // Sideways: the filter chips or a card carousel. Leave it alone.
          g.mode = "native";
        } else {
          const list = scrollRef.current;
          const atTop = !list || list.scrollTop <= 0;
          const isFull = current() <= 1;
          // When fully open, the list scrolls; pulling down from its top moves the sheet.
          const listScrolls = g.inList && isFull && (dy < 0 || !atTop);
          g.mode = listScrolls ? "native" : "sheet";
          if (g.mode === "sheet") {
            // Restart from here so the sheet doesn't jump by the slop distance.
            g.startY = t.clientY;
            g.startOffset = current();
            setDragging(true);
            suppressClick.current = true;
          }
        }
      }

      if (g.mode !== "sheet") return;
      if (e.cancelable) e.preventDefault();
      const raw = g.startOffset + (t.clientY - g.startY);
      // Rubber-band past the ends instead of a hard stop.
      const next = raw < 0 ? -rubber(-raw) : raw > max ? max + rubber(raw - max) : raw;
      y.set(next);
      g.samples.push({ t: e.timeStamp, y: t.clientY });
      if (g.samples.length > 6) g.samples.shift();
    };

    const onEnd = (e: TouchEvent) => {
      if (!g) return;
      const still = Array.from(e.touches).some((x) => x.identifier === g!.id);
      if (still) return;
      const gesture = g;
      g = null;
      if (gesture.mode !== "sheet") return;
      setDragging(false);
      // Let the click that may follow this touchend pass through the guard first.
      setTimeout(() => (suppressClick.current = false), 0);

      // Velocity in px/ms from the last ~100 ms of movement.
      const now = gesture.samples[gesture.samples.length - 1];
      const from = gesture.samples.find((s) => now.t - s.t <= 100) ?? gesture.samples[0];
      const v = now.t > from.t ? (now.y - from.y) / (now.t - from.t) : 0;
      setSnapRef.current(pickSnap(current(), v, offsetForRef.current), v * 1000);
    };

    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchmove", onMove, { passive: false });
    el.addEventListener("touchend", onEnd);
    el.addEventListener("touchcancel", onEnd);
    return () => {
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onEnd);
      el.removeEventListener("touchcancel", onEnd);
    };
  }, [height, y]);

  // Mouse drag on the header (small desktop windows, testing).
  const onHeaderPointerDown = (e: ReactPointerEvent) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    const startY = e.clientY;
    const startOffset = Number(y.get()) || 0;
    const max = offsetFor("peek");
    let moved = false;
    let last = { t: e.timeStamp, y: e.clientY };
    let v = 0;
    const move = (ev: PointerEvent) => {
      const dy = ev.clientY - startY;
      if (!moved && Math.abs(dy) < SLOP) return;
      if (!moved) {
        moved = true;
        anim.current?.stop();
        setDragging(true);
        suppressClick.current = true;
      }
      y.set(Math.min(max, Math.max(0, startOffset + dy)));
      if (ev.timeStamp > last.t) v = (ev.clientY - last.y) / (ev.timeStamp - last.t);
      last = { t: ev.timeStamp, y: ev.clientY };
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      if (!moved) return;
      setDragging(false);
      setTimeout(() => (suppressClick.current = false), 0);
      setSnap(pickSnap(Number(y.get()), v, offsetFor), v * 1000);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  // Tap the handle: step up (peek → half → full); from full, back to half.
  const onHandleClick = () => setSnap(snap === "peek" ? "half" : snap === "half" ? "full" : "half");

  const isFull = snap === "full";

  return (
    <motion.section
      ref={sheetRef}
      aria-label={label}
      data-sheet
      data-snap={snap}
      className={cn(
        "pointer-events-auto fixed inset-x-0 bottom-0 z-30 flex flex-col rounded-t-[28px] border-2 border-b-0 border-hairline bg-paper shadow-soft-xl will-change-transform",
        className,
      )}
      style={{ y, height: height || `${SHEET_VH * 100}dvh`, overscrollBehavior: "contain" }}
      onClickCapture={(e) => {
        if (suppressClick.current) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
    >
      <div
        className={cn("shrink-0 select-none px-5 pb-3", dragging ? "cursor-grabbing" : "cursor-grab")}
        onPointerDown={onHeaderPointerDown}
      >
        {/* Big, easy target: the whole top strip is the handle. */}
        <button
          type="button"
          onClick={onHandleClick}
          className="-mx-5 flex h-9 w-[calc(100%+2.5rem)] items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-deep"
          aria-label={isFull ? "Show less of the list" : "Show more of the list"}
          aria-expanded={isFull}
        >
          <span className="block h-1.5 w-12 rounded-full bg-ink/20" />
        </button>
        {header}
      </div>
      <div
        ref={scrollRef}
        data-sheet-scroll
        className={cn(
          "min-h-0 flex-1 overscroll-contain px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]",
          // Only the fully open sheet scrolls its list; below that, a swipe on the
          // list moves the sheet (otherwise the bottom of the list is off-screen).
          isFull && !dragging ? "overflow-y-auto" : "overflow-hidden",
        )}
      >
        {children}
      </div>
    </motion.section>
  );
}

/** Where to settle after a drag: a quick flick goes one step that way, else the nearest snap. */
export function pickSnap(offset: number, velocity: number, offsetFor: (s: SheetSnap) => number): SheetSnap {
  const order: SheetSnap[] = ["full", "half", "peek"];
  const positions = order.map(offsetFor);
  if (Math.abs(velocity) > FLICK) {
    if (velocity < 0) {
      // Up: the first snap above where we are now.
      for (let i = order.length - 1; i >= 0; i--) if (positions[i] < offset - 4) return order[i];
      return "full";
    }
    for (let i = 0; i < order.length; i++) if (positions[i] > offset + 4) return order[i];
    return "peek";
  }
  let best = 0;
  positions.forEach((p, i) => {
    if (Math.abs(p - offset) < Math.abs(positions[best] - offset)) best = i;
  });
  return order[best];
}

function rubber(distance: number) {
  // Diminishing returns: 100px of finger ≈ 35px of sheet.
  return 60 * Math.log1p(distance / 100);
}

"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

const Placeholder = () => <div className="h-full w-full bg-[#F4F1E3]" aria-hidden />;

const MiniMap = dynamic(() => import("@/components/map/mini-map").then((m) => m.MiniMap), {
  ssr: false,
  loading: Placeholder,
});

type Props = React.ComponentProps<typeof MiniMap>;

/**
 * The detail-page map, loaded only when it scrolls near the screen. MapLibre is
 * the biggest script in the app (about 300 KB), so on a cheap phone the post's
 * details and "I'm coming" become usable first and the map follows.
 */
export function LazyMiniMap(props: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || visible) return;
    if (typeof IntersectionObserver === "undefined") {
      // Very old browsers: just load it.
      const t = setTimeout(() => setVisible(true));
      return () => clearTimeout(t);
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: "0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [visible]);

  return (
    <div ref={ref} className="h-full w-full">
      {visible ? <MiniMap {...props} /> : <Placeholder />}
    </div>
  );
}

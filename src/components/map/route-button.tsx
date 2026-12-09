"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Navigation } from "lucide-react";
import { buttonStyles, type ButtonVariant } from "@/components/ui/button";

// The map script is big; load the directions view only when someone opens it.
const RouteView = dynamic(() => import("./route-view").then((m) => m.RouteView), { ssr: false });

const HISTORY_KEY = "fmDirections";

type Props = {
  lat: number;
  lng: number;
  label: string;
  /** Text on the button. */
  children: React.ReactNode;
  approximate?: boolean;
  variant?: ButtonVariant;
};

/**
 * Opens the in-app directions view: a route line from you to the pickup with a travel time.
 * The phone's back button closes it, like any other screen.
 */
export function RouteButton({ lat, lng, label, children, approximate, variant = "primary" }: Props) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const show = () => {
    window.history.pushState({ ...window.history.state, [HISTORY_KEY]: true }, "");
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const onPop = () => setOpen(false);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [open]);

  const close = useCallback(() => {
    if (window.history.state?.[HISTORY_KEY]) window.history.back();
    else setOpen(false);
    buttonRef.current?.focus();
  }, []);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={show}
        className={buttonStyles({ variant, size: "lg", className: "w-full" })}
      >
        <Navigation className="size-5" aria-hidden />
        {children}
      </button>
      {/* On <body>, outside the reservation card's live region and any clipping parents. */}
      {open
        ? createPortal(<RouteView to={{ lat, lng }} label={label} approximate={approximate} onClose={close} />, document.body)
        : null}
    </>
  );
}

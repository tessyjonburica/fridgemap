import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Teach tailwind-merge about our custom tokens so it merges them correctly.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      shadow: ["shadow-soft-sm", "shadow-soft", "shadow-soft-lg", "shadow-soft-xl"],
      rounded: ["rounded-card", "rounded-card-sm", "rounded-tile"],
    },
  },
});

/** Join class names and resolve Tailwind conflicts (last one wins). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

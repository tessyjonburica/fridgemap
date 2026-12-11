import { cn } from "@/lib/utils/cn";
import { X_HANDLE, X_URL } from "@/lib/social";

/** The current X logo (the "𝕏" mark), drawn in currentColor. */
export function XLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
    </svg>
  );
}

/** A small, quiet icon link to @tessy_dev on X. Opens in a new tab. */
export function XLink({ className }: { className?: string }) {
  return (
    <a
      href={X_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Follow @${X_HANDLE} on X (opens in a new tab)`}
      title={`@${X_HANDLE} on X`}
      className={cn("inline-grid size-11 place-items-center rounded-full transition-colors", className)}
    >
      <XLogo className="size-4" />
    </a>
  );
}

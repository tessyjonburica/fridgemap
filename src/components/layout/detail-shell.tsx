import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { FridgeSticker } from "@/components/stickers/stickers";
import { Skeleton } from "@/components/ui/skeleton";
import { AccountButton } from "@/components/auth/account-button";

/** Page frame for post and spot pages: slim header, centred column. */
export function DetailShell({ children }: { children: ReactNode }) {
  return (
    <div className="grid-texture-light flex min-h-dvh flex-col bg-paper">
      <header className="sticky top-0 z-20 border-b border-hairline bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-2xl items-center justify-between gap-3 px-4">
          <Link
            href="/map"
            className="inline-flex h-11 items-center gap-2 rounded-full pl-2 pr-4 text-ink-70 transition-colors hover:bg-black/5 hover:text-ink"
          >
            <ArrowLeft className="size-5" aria-hidden />
            Food nearby
          </Link>
          <div className="flex items-center gap-2">
            <AccountButton />
            <Link href="/" className="flex items-center gap-2 text-lg" aria-label="FridgeMap home">
              <span className="grid size-9 place-items-center rounded-full bg-mint">
                <FridgeSticker className="size-6" />
              </span>
              <span className="hidden sm:inline">
                <span className="text-deep">Fridge</span>Map
              </span>
            </Link>
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-2xl flex-1 px-4 pb-16 pt-5">{children}</main>
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="space-y-5" aria-label="Loading" role="status">
      <Skeleton className="h-52 w-full rounded-card" />
      <Skeleton className="h-8 w-3/4" />
      <Skeleton className="h-4 w-1/2" />
      <Skeleton className="h-24 w-full rounded-card-sm" />
      <Skeleton className="h-14 w-full rounded-full" />
    </div>
  );
}

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { AccountButton } from "@/components/auth/account-button";

/** Wider frame than DetailShell: the admin queues read better with room for two columns. */
export function AdminShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      <header className="sticky top-0 z-20 border-b border-hairline bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4">
          <Link
            href="/map"
            className="inline-flex h-11 items-center gap-2 rounded-full pl-2 pr-4 text-ink-70 transition-colors hover:bg-black/5 hover:text-ink"
          >
            <ArrowLeft className="size-5" aria-hidden />
            Map
          </Link>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-deep px-3 py-1.5 text-sm text-white">
              <ShieldCheck className="size-4" aria-hidden />
              Admin
            </span>
            <AccountButton />
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 pb-16 pt-5">{children}</main>
    </div>
  );
}

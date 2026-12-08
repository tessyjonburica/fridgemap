import Link from "next/link";
import { AccountButton } from "@/components/auth/account-button";
import { FridgeSticker } from "@/components/stickers/stickers";
import { ButtonLink } from "@/components/ui/button";

const NAV = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/safety", label: "Food safety" },
  { href: "/about", label: "About" },
];

export function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2 text-xl" aria-label="FridgeMap home">
      <span className="grid size-10 place-items-center rounded-full border-2 border-hairline bg-mint">
        <FridgeSticker className="size-7" />
      </span>
      <span className={dark ? "text-white" : "text-ink"}>
        <span className={dark ? "text-accent" : "text-deep"}>Fridge</span>Map
      </span>
    </Link>
  );
}

/** Header for the landing, about, safety and legal pages. */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-hairline bg-paper/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 md:h-20 md:px-6">
        <Logo />
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="rounded-full px-4 py-2 text-ink-70 transition-colors hover:bg-black/5 hover:text-ink"
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <AccountButton compact />
          <ButtonLink href="/map" size="sm">
            Find food
          </ButtonLink>
        </div>
      </div>
    </header>
  );
}

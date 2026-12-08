import Link from "next/link";
import { CookedMealSticker, FridgeSticker, HeartSticker, PinSticker } from "@/components/stickers/stickers";
import { ButtonLink } from "@/components/ui/button";
import { getImpactStats, type ImpactStats } from "@/lib/queries/impact";

const fmt = new Intl.NumberFormat("en");

const TILES: { key: keyof ImpactStats; label: string; tone: string; Sticker: typeof PinSticker }[] = [
  { key: "activeNow", label: "on the map right now", tone: "bg-accent text-ink", Sticker: PinSticker },
  { key: "portionsShared", label: "portions picked up", tone: "bg-butter text-ink", Sticker: CookedMealSticker },
  { key: "postsTotal", label: "times food was shared", tone: "bg-blush text-ink", Sticker: HeartSticker },
  { key: "spotsTotal", label: "community spots", tone: "bg-sky text-ink", Sticker: FridgeSticker },
];

/** Live totals from impact_stats(). Shows a friendly note instead if they can't be loaded. */
export async function ImpactNumbers() {
  let stats: ImpactStats | null = null;
  try {
    stats = await getImpactStats();
  } catch {
    stats = null;
  }

  if (!stats) {
    return (
      <div className="mt-10 rounded-card border border-white/15 bg-white/5 p-6 md:p-8">
        <p className="text-lg">We couldn&apos;t load the numbers just now.</p>
        <p className="mt-1 text-white/70">The map is still live, so go and have a look.</p>
        <ButtonLink href="/map" variant="accent" className="mt-5" arrow>
          See food nearby
        </ButtonLink>
      </div>
    );
  }

  const justStarting = stats.postsTotal === 0;

  return (
    <>
      <dl className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
        {TILES.map(({ key, label, tone, Sticker }, i) => (
          <div
            key={key}
            className={`relative overflow-hidden rounded-card-sm border-2 border-ink/80 p-4 md:rounded-card md:p-6 ${tone} ${i % 2 ? "md:rotate-1" : "md:-rotate-1"}`}
          >
            <Sticker aria-hidden className="absolute -right-2 -top-2 size-12 rotate-12 opacity-90 md:size-14" />
            <dt className="sr-only">{label}</dt>
            <dd className="text-4xl tabular-nums md:text-6xl">{fmt.format(stats[key])}</dd>
            <dd aria-hidden className="mt-2 text-sm leading-snug text-ink/75 md:text-base">
              {label}
            </dd>
          </div>
        ))}
      </dl>
      {justStarting ? (
        <p className="mt-6 text-white/75">
          We&apos;re just getting started.{" "}
          <Link href="/share" className="text-accent underline underline-offset-4">
            Be one of the first to share food
          </Link>
          .
        </p>
      ) : null}
    </>
  );
}

export function ImpactNumbersSkeleton() {
  return (
    <div className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5" role="status" aria-label="Loading numbers">
      {TILES.map((t) => (
        <div key={t.key} className="h-32 animate-pulse rounded-card-sm bg-white/10 md:h-40 md:rounded-card" />
      ))}
    </div>
  );
}

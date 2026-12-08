"use client";

import { Hourglass } from "lucide-react";
import { useNow } from "@/hooks/use-now";
import { limitLiftsAt } from "@/lib/safety";
import { ButtonLink } from "@/components/ui/button";

/** Shown instead of the share flow when someone has posted 5 times in 24 hours. */
export function DailyLimitNotice({ limit, nextPostAt }: { limit: number; nextPostAt: string | null }) {
  const now = useNow();
  const when = nextPostAt && now !== null ? limitLiftsAt(nextPostAt, now) : null;
  return (
    <section className="rounded-card border-2 border-hairline bg-butter p-6" role="status">
      <Hourglass className="size-7 text-ink" aria-hidden />
      <h1 className="mt-3 text-2xl leading-tight text-ink">You&apos;ve shared {limit} times today. Thank you!</h1>
      <p className="mt-2 leading-relaxed text-ink-70">
        To keep the map fair and free of spam, everyone can share up to {limit} times in 24 hours.
        {when ? ` You can share again ${when}.` : " You can share again in a few hours."}
      </p>
      <p className="mt-2 text-sm leading-relaxed text-ink-70">
        Still have food? Keep one of your live posts open longer from My food, or take it to a community fridge nearby.
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        <ButtonLink href="/me">My food</ButtonLink>
        <ButtonLink href="/map" variant="ghost">
          See the map
        </ButtonLink>
      </div>
    </section>
  );
}

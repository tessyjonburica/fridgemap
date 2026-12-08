import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DetailShell } from "@/components/layout/detail-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { getAccountStatus, getSessionUser } from "@/lib/auth";
import { ButtonLink } from "@/components/ui/button";
import { BlockedNotice } from "@/components/safety/blocked-notice";
import { DailyLimitNotice } from "@/components/safety/daily-limit-notice";
import { ShareFlow } from "./share-flow";

export const metadata: Metadata = {
  title: "Share food",
  description: "Post extra food in three quick steps so people nearby can pick it up.",
  robots: { index: false },
};

export default function SharePage() {
  return (
    <DetailShell>
      <Suspense fallback={<ShareSkeleton />}>
        <ShareGate />
      </Suspense>
    </DetailShell>
  );
}

async function ShareGate() {
  const user = await getSessionUser();
  if (!user) redirect("/signin?next=/share");
  const status = await getAccountStatus();
  if (status?.isBlocked) {
    return (
      <div className="space-y-4">
        <BlockedNotice />
        <ButtonLink href="/map" variant="ghost" arrow>
          See food nearby
        </ButtonLink>
      </div>
    );
  }
  if (status && status.postsLast24h >= status.dailyLimit) {
    return <DailyLimitNotice limit={status.dailyLimit} nextPostAt={status.nextPostAt} />;
  }
  return <ShareFlow userId={user.id} />;
}

function ShareSkeleton() {
  return (
    <div className="space-y-5" role="status" aria-label="Loading">
      <Skeleton className="h-3 w-full rounded-full" />
      <Skeleton className="h-9 w-2/3" />
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="h-24 rounded-card-sm" />
        ))}
      </div>
    </div>
  );
}

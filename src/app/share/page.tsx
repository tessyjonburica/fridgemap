import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DetailShell } from "@/components/layout/detail-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { getSessionUser } from "@/lib/auth";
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

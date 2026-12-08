import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DetailShell } from "@/components/layout/detail-shell";
import { PostCardSkeleton, Skeleton } from "@/components/ui/skeleton";
import { getSessionUser } from "@/lib/auth";
import { MyFood } from "./my-food";

export const metadata: Metadata = {
  title: "My food",
  description: "Food you've shared and food you're picking up.",
  robots: { index: false },
};

export default function MePage() {
  return (
    <DetailShell>
      <Suspense fallback={<MeSkeleton />}>
        <MeGate />
      </Suspense>
    </DetailShell>
  );
}

async function MeGate() {
  const user = await getSessionUser();
  if (!user) redirect("/signin?next=/me");
  return <MyFood userId={user.id} />;
}

function MeSkeleton() {
  return (
    <div className="space-y-4" role="status" aria-label="Loading">
      <Skeleton className="h-9 w-1/2" />
      <PostCardSkeleton />
      <PostCardSkeleton />
    </div>
  );
}

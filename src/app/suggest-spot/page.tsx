import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DetailShell } from "@/components/layout/detail-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { ButtonLink } from "@/components/ui/button";
import { BlockedNotice } from "@/components/safety/blocked-notice";
import { getAccountStatus, getSessionUser } from "@/lib/auth";
import { SuggestSpotForm } from "./suggest-spot-form";

export const metadata: Metadata = {
  title: "Suggest a spot",
  description: "Know a community fridge, food bank or place that gives away food? Add it to FridgeMap.",
  robots: { index: false },
};

export default function SuggestSpotPage() {
  return (
    <DetailShell>
      <Suspense fallback={<FormSkeleton />}>
        <Gate />
      </Suspense>
    </DetailShell>
  );
}

async function Gate() {
  const user = await getSessionUser();
  if (!user) redirect("/signin?next=/suggest-spot");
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
  return <SuggestSpotForm />;
}

function FormSkeleton() {
  return (
    <div className="space-y-5" role="status" aria-label="Loading">
      <Skeleton className="h-9 w-2/3" />
      <Skeleton className="h-14 w-full rounded-card-sm" />
      <div className="grid grid-cols-2 gap-3">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-16 rounded-card-sm" />
        ))}
      </div>
      <Skeleton className="h-72 w-full rounded-card" />
    </div>
  );
}

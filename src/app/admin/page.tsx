import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { getAccountStatus, getSessionUser } from "@/lib/auth";
import { AdminShell } from "./admin-shell";
import { AdminApp } from "./admin-app";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <AdminShell>
      <Suspense fallback={<AdminSkeleton />}>
        <Gate />
      </Suspense>
    </AdminShell>
  );
}

async function Gate() {
  const user = await getSessionUser();
  if (!user) redirect("/signin?next=/admin");
  const status = await getAccountStatus();
  if (!status?.isAdmin) {
    return (
      <EmptyState
        mood="curious"
        title="This page is for the FridgeMap team"
        description="Your account doesn't have admin access. If you should, ask whoever runs FridgeMap to add you."
        action={<ButtonLink href="/map" arrow>See food nearby</ButtonLink>}
      />
    );
  }
  return <AdminApp myId={user.id} />;
}

function AdminSkeleton() {
  return (
    <div className="space-y-4" role="status" aria-label="Loading">
      <Skeleton className="h-9 w-40" />
      <Skeleton className="h-12 w-full rounded-full" />
      <Skeleton className="h-40 w-full rounded-card-sm" />
      <Skeleton className="h-40 w-full rounded-card-sm" />
    </div>
  );
}

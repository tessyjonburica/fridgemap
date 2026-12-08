import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DetailShell } from "@/components/layout/detail-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { getSessionUser } from "@/lib/auth";
import { safeNext } from "@/lib/safe-next";
import { SignInForm } from "./signin-form";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to FridgeMap with a link sent to your email. No password needed.",
  robots: { index: false },
};

export default function SignInPage({ searchParams }: PageProps<"/signin">) {
  return (
    <DetailShell>
      <div className="mx-auto max-w-md pt-4 sm:pt-10">
        <Suspense fallback={<Skeleton className="h-96 w-full rounded-card" />}>
          <SignInGate searchParams={searchParams} />
        </Suspense>
      </div>
    </DetailShell>
  );
}

async function SignInGate({ searchParams }: { searchParams: PageProps<"/signin">["searchParams"] }) {
  const params = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const next = safeNext(one(params.next));
  // Already signed in: carry on to where they were going.
  if (await getSessionUser()) redirect(next);
  return <SignInForm next={next} linkError={one(params.error) === "link"} />;
}

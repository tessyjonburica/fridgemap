import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DetailShell, DetailSkeleton } from "@/components/layout/detail-shell";
import { getSpot } from "@/lib/queries/detail";
import { siteUrl } from "@/lib/share";
import { SPOT_KIND_LABEL } from "@/lib/spots";
import { SpotView } from "./spot-view";

export async function generateMetadata({ params }: PageProps<"/s/[id]">): Promise<Metadata> {
  const { id } = await params;
  const data = await getSpot(id);
  if (!data) return { title: "Spot not found" };
  const { spot } = data;
  const description =
    spot.description ??
    `${SPOT_KIND_LABEL[spot.kind]}${spot.area_label ? ` in ${spot.area_label}` : ""}. See when it was last stocked on FridgeMap.`;
  return {
    title: spot.name,
    description,
    openGraph: { title: spot.name, description, type: "website", url: `/s/${spot.id}` },
    twitter: { card: "summary_large_image", title: spot.name, description },
  };
}

export default function SpotPage({ params }: PageProps<"/s/[id]">) {
  return (
    <DetailShell>
      <Suspense fallback={<DetailSkeleton />}>
        <SpotContent params={params} />
      </Suspense>
    </DetailShell>
  );
}

async function SpotContent({ params }: { params: PageProps<"/s/[id]">["params"] }) {
  const { id } = await params;
  const data = await getSpot(id);
  if (!data) notFound();
  return <SpotView spot={data.spot} updates={data.updates} url={`${siteUrl()}/s/${data.spot.id}`} />;
}

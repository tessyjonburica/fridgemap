import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/json-ld";
import { pageMetadata } from "@/lib/site";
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
  if (!data) return { title: "Spot not found", robots: { index: false } };
  const { spot } = data;
  const where = spot.area_label ? ` in ${spot.area_label}` : "";
  const description =
    spot.description ??
    `${SPOT_KIND_LABEL[spot.kind]}${where} with free food. See when it was last stocked and get directions on FridgeMap.`;
  return {
    ...pageMetadata({ title: `${spot.name}: ${SPOT_KIND_LABEL[spot.kind].toLowerCase()}${where}`, description, path: `/s/${spot.id}` }),
    robots: spot.is_demo ? { index: false, follow: true } : undefined,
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
  const { spot } = data;
  const url = `${siteUrl()}/s/${spot.id}`;
  return (
    <>
      <SpotView spot={spot} updates={data.updates} url={url} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Place",
          name: spot.name,
          description: spot.description ?? `${SPOT_KIND_LABEL[spot.kind]} with free food`,
          url,
          geo: { "@type": "GeoCoordinates", latitude: spot.lat, longitude: spot.lng },
          address: {
            "@type": "PostalAddress",
            streetAddress: spot.address ?? undefined,
            addressLocality: spot.area_label ?? undefined,
          },
          isAccessibleForFree: true,
          publicAccess: true,
        }}
      />
    </>
  );
}

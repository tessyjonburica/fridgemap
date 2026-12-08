import { ImageResponse } from "next/og";
import { getSpot } from "@/lib/queries/detail";
import { OG_PASTEL, OG_SIZE, OgCard } from "@/lib/og";
import { SPOT_KIND_LABEL } from "@/lib/spots";
import { FridgeSticker } from "@/components/stickers/stickers";

export const alt = "A food spot on FridgeMap";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getSpot(id);
  const spot = data?.spot;
  return new ImageResponse(
    <OgCard
      sticker={<FridgeSticker width={260} height={260} />}
      pastel={OG_PASTEL.sky}
      eyebrow={spot ? SPOT_KIND_LABEL[spot.kind] : "Food spot"}
      title={spot?.name ?? "Free food, right around the corner"}
      detail={spot ? [spot.area_label, spot.hours_text].filter(Boolean).join(" · ") : "Find food near you on FridgeMap"}
    />,
    size,
  );
}

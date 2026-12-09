import { ImageResponse } from "next/og";
import { FridgeSticker } from "@/components/stickers/stickers";
import { OG_PASTEL, OG_SIZE, OgCard } from "@/lib/og";

// Default link preview for every page that doesn't draw its own (posts and spots do).
export const alt = "FridgeMap: find and share free food near you in Lagos";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    <OgCard
      sticker={<FridgeSticker width={280} height={280} />}
      pastel={OG_PASTEL.mint}
      eyebrow="Free food in Lagos"
      title="Free food, right around the corner"
      detail="Find free food near you, or share what you have extra"
    />,
    size,
  );
}

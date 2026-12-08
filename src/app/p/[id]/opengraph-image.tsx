import { ImageResponse } from "next/og";
import { pastelForTags } from "@/lib/food";
import { getPost } from "@/lib/queries/detail";
import { OG_PASTEL, OG_SIZE, OgCard } from "@/lib/og";
import { FoodSticker } from "@/components/stickers/stickers";

export const alt = "Free food on FridgeMap";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const post = await getPost(id);
  if (!post) {
    return new ImageResponse(
      <OgCard sticker={<FoodSticker tag="other" width={260} height={260} />} pastel={OG_PASTEL.mint} eyebrow="Free food" title="Free food, right around the corner" detail="Find food near you on FridgeMap" />,
      size,
    );
  }
  const open = post.status === "active" && post.portions_left > 0 && Date.parse(post.ends_at) > Date.now();
  const detail = [post.area_label, open ? `${post.portions_left} of ${post.portions_total} portions left` : "All gone, thank you!"]
    .filter(Boolean)
    .join(" · ");
  return new ImageResponse(
    <OgCard
      sticker={<FoodSticker tag={post.tags[0] ?? "other"} width={260} height={260} />}
      pastel={OG_PASTEL[pastelForTags(post.tags)]}
      eyebrow={post.kind === "spot_update" ? "Just stocked" : "Free food nearby"}
      title={post.title}
      detail={detail}
    />,
    size,
  );
}

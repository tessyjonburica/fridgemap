import type { ReactNode } from "react";
import { FridgeSticker } from "@/components/stickers/stickers";

// Shared look for link preview images (WhatsApp, X, iMessage…): 1200×630,
// cream paper, a big sticker on a pastel tile, title and one line of detail.

export const OG_SIZE = { width: 1200, height: 630 };

export const OG_PASTEL: Record<string, string> = {
  mint: "#E6F7E5",
  butter: "#FAF2D6",
  sky: "#DCEBFC",
  blush: "#FFE9E9",
  peach: "#FDE8DC",
  aqua: "#D9F5EE",
};

export function OgCard({
  sticker,
  pastel,
  eyebrow,
  title,
  detail,
}: {
  sticker: ReactNode;
  pastel: string;
  eyebrow: string;
  title: string;
  detail: string;
}) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: "#FFFDF2",
        padding: 64,
        gap: 56,
        alignItems: "center",
        color: "#0A2623",
        fontFamily: "sans-serif",
      }}
    >
      <div
        style={{
          width: 380,
          height: 380,
          borderRadius: 48,
          background: pastel,
          border: "6px solid #0A2623",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        {sticker}
      </div>
      <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: 20 }}>
        <div
          style={{
            display: "flex",
            alignSelf: "flex-start",
            background: "#7AD371",
            borderRadius: 999,
            padding: "10px 24px",
            fontSize: 28,
          }}
        >
          {eyebrow}
        </div>
        <div style={{ fontSize: title.length > 48 ? 56 : 68, lineHeight: 1.08, display: "flex" }}>{title}</div>
        <div style={{ fontSize: 32, color: "rgba(10,38,35,0.7)", display: "flex" }}>{detail}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 24, fontSize: 32 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 999,
              background: "#E6F7E5",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <FridgeSticker width={40} height={40} />
          </div>
          <span style={{ color: "#0F3934" }}>FridgeMap</span>
          <span style={{ color: "rgba(10,38,35,0.5)", fontSize: 26 }}>· free food nearby</span>
        </div>
      </div>
    </div>
  );
}

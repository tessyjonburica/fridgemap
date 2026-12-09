// Builds every favicon and app icon from the fridge sticker logo.
// Run after changing the logo: `node scripts/generate-icons.mjs`
// Uses sharp, which ships with Next.js.

import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";

const INK = "#0A2623";
const MINT = "#E6F7E5";
const RING = "#D3E2D2";
const LEAF = "#7AD371";

// The FridgeSticker from src/components/stickers/stickers.tsx (64×64 viewBox).
const fridge = `
  <g fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
    <rect x="16" y="6" width="32" height="52" rx="6" fill="#FFFFFF"/>
    <path d="M16 26h32"/>
    <path d="M22 13v7M22 32v10" stroke-width="3.5"/>
    <circle cx="38" cy="16" r="3" fill="${LEAF}" stroke-width="2"/>
    <path d="M34 40c2 2 6 2 8 0" stroke-width="2.5"/>
  </g>
  <circle cx="35" cy="35" r="1.6" fill="${INK}"/>
  <circle cx="41" cy="35" r="1.6" fill="${INK}"/>`;

/** The fridge, scaled to `scale` of the canvas and centred. */
const placed = (scale) => {
  const offset = (64 - 64 * scale) / 2;
  return `<g transform="translate(${offset} ${offset}) scale(${scale})">${fridge}</g>`;
};

const svg = (body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="512" height="512">${body}</svg>`;

// Round badge, like the logo in the site header. Transparent corners.
const badge = (scale) =>
  svg(`<circle cx="32" cy="32" r="31" fill="${MINT}" stroke="${RING}" stroke-width="2"/>${placed(scale)}`);

// Full-bleed square for platforms that crop their own shape (iOS, Android maskable).
const square = (scale) => svg(`<rect width="64" height="64" fill="${MINT}"/>${placed(scale)}`);

const SHAPES = {
  badge: badge(0.72),
  badgeSmall: badge(0.86), // bigger fridge so it reads at 16 px
  apple: square(0.7),
  maskable: square(0.56), // inside the 80% safe zone
};

const png = (shape, size) => sharp(Buffer.from(SHAPES[shape])).resize(size, size).png().toBuffer();

/** A .ico holding PNG images (supported by every current browser). */
function ico(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  const entries = [];
  let offset = 6 + 16 * images.length;
  for (const { size, data } of images) {
    const e = Buffer.alloc(16);
    e.writeUInt8(size >= 256 ? 0 : size, 0);
    e.writeUInt8(size >= 256 ? 0 : size, 1);
    e.writeUInt16LE(1, 4);
    e.writeUInt16LE(32, 6);
    e.writeUInt32LE(data.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += data.length;
    entries.push(e);
  }
  return Buffer.concat([header, ...entries, ...images.map((i) => i.data)]);
}

await mkdir("public/icons", { recursive: true });

// Next.js metadata files in src/app are linked from every page automatically.
await writeFile("src/app/icon.svg", SHAPES.badge.replace(' width="512" height="512"', ""));
await writeFile(
  "src/app/favicon.ico",
  ico(await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await png("badgeSmall", size) })))),
);
await writeFile("src/app/apple-icon.png", await png("apple", 180));

// Web app manifest icons (see src/app/manifest.ts).
for (const size of [192, 512]) {
  await writeFile(`public/icons/icon-${size}.png`, await png("badge", size));
  await writeFile(`public/icons/maskable-${size}.png`, await png("maskable", size));
}

console.log("Icons written to src/app and public/icons");

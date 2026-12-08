// Shrink photos in the browser before upload: about 1200px on the long side,
// WebP where the browser supports it (JPEG otherwise). Keeps uploads small on
// cheap phones and slow networks, and strips EXIF data (including GPS).

export const MAX_PHOTO_EDGE = 1200;
export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // matches the post-photos bucket limit
export const MAX_SOURCE_BYTES = 25 * 1024 * 1024;

export type ShrunkPhoto = { blob: Blob; type: "image/webp" | "image/jpeg"; width: number; height: number };

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

async function decode(file: File): Promise<{ source: CanvasImageSource; width: number; height: number; close: () => void }> {
  if ("createImageBitmap" in window) {
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
      return { source: bmp, width: bmp.width, height: bmp.height, close: () => bmp.close() };
    } catch {
      // Fall through to <img> (older Safari, some HEIC cases).
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    return { source: img, width: img.naturalWidth, height: img.naturalHeight, close: () => URL.revokeObjectURL(url) };
  } catch {
    URL.revokeObjectURL(url);
    throw new Error("unreadable");
  }
}

export async function shrinkImage(file: File): Promise<ShrunkPhoto> {
  if (!file.type.startsWith("image/")) throw new Error("not_image");
  if (file.size > MAX_SOURCE_BYTES) throw new Error("too_big");

  const img = await decode(file);
  try {
    const scale = Math.min(1, MAX_PHOTO_EDGE / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("unreadable");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img.source, 0, 0, width, height);

    for (const quality of [0.8, 0.65, 0.5]) {
      const webp = await toBlob(canvas, "image/webp", quality);
      // Browsers without WebP encoding hand back a PNG instead.
      const blob = webp && webp.type === "image/webp" ? webp : await toBlob(canvas, "image/jpeg", quality);
      if (!blob) continue;
      if (blob.size <= MAX_UPLOAD_BYTES) {
        return { blob, type: blob.type === "image/webp" ? "image/webp" : "image/jpeg", width, height };
      }
    }
    throw new Error("too_big");
  } finally {
    img.close();
  }
}

export function photoErrorMessage(e: unknown): string {
  const code = e instanceof Error ? e.message : "";
  if (code === "not_image") return "That file isn't a photo. Try a JPG or PNG.";
  if (code === "too_big") return "That photo is too large. Try another one.";
  return "We couldn't read that photo. Try another one.";
}

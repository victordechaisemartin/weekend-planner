import { DataError } from "@/lib/data/types";

const MAX_SIDE = 800;

/**
 * Redraws a picture small enough for a phone screen. The copy also leaves
 * behind what cameras hide in a file, such as the place where it was taken.
 */
export async function shrinkPhoto(file: Blob): Promise<Blob> {
  let image: ImageBitmap;
  try {
    image = await createImageBitmap(file);
  } catch {
    throw new DataError("bad_photo"); // not a picture that this browser can read
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();

  const save = (type: string) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85));
  const webp = await save("image/webp");
  if (webp?.type === "image/webp") return webp;
  // Safari cannot write WebP. Only PNG and WebP pictures may be see-through.
  const other = await save(/png|webp/.test(file.type) ? "image/png" : "image/jpeg");
  if (!other) throw new DataError("bad_photo");
  return other;
}

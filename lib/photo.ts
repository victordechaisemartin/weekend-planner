import { DataError, type NewPicture } from "@/lib/data/types";

const MAX_SIDE = 800;
/** A plan is zoomed in on, so it keeps more detail. */
const MAX_PLAN_SIDE = 2400;

/**
 * Redraws a picture small enough for a phone screen. The copy also leaves
 * behind what cameras hide in a file, such as the place where it was taken.
 */
async function redraw(file: Blob, maxSide: number, seeThrough: boolean): Promise<NewPicture> {
  let image: ImageBitmap;
  try {
    image = await createImageBitmap(file);
  } catch {
    throw new DataError("bad_photo"); // not a picture that this browser can read
  }
  const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  const width = (canvas.width = Math.max(1, Math.round(image.width * scale)));
  const height = (canvas.height = Math.max(1, Math.round(image.height * scale)));
  const pen = canvas.getContext("2d");
  if (pen && !seeThrough) {
    pen.fillStyle = "#FFFFFF";
    pen.fillRect(0, 0, width, height);
  }
  pen?.drawImage(image, 0, 0, width, height);
  image.close();

  const save = (type: string) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85));
  const webp = await save("image/webp");
  if (webp?.type === "image/webp") return { file: webp, width, height };
  // Safari cannot write WebP. Only PNG and WebP pictures may be see-through.
  const other = await save(seeThrough && /png|webp/.test(file.type) ? "image/png" : "image/jpeg");
  if (!other) throw new DataError("bad_photo");
  return { file: other, width, height };
}

export const shrinkPhoto = async (file: Blob): Promise<Blob> =>
  (await redraw(file, MAX_SIDE, true)).file;

export const shrinkPlan = (file: Blob): Promise<NewPicture> => redraw(file, MAX_PLAN_SIDE, false);

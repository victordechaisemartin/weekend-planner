import type { Picture, Pin } from "@/lib/data/types";

async function loadPicture(url: string): Promise<HTMLImageElement> {
  // A copy that the browser kept from the page may not be allowed on a canvas,
  // so it is asked for again.
  const answer = await fetch(url, { cache: "no-store" });
  if (!answer.ok) throw new Error(`The picture answered ${answer.status}`);
  const local = URL.createObjectURL(await answer.blob());
  try {
    const image = new Image();
    image.src = local;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(local);
  }
}

/** The map as one picture with its pins, to keep on a phone without network */
export async function drawSiteMap(picture: Picture, pins: Pin[]): Promise<Blob> {
  const image = await loadPicture(picture.url);
  const canvas = document.createElement("canvas");
  const width = (canvas.width = Math.min(2400, Math.max(1200, picture.width)));
  const height = (canvas.height = Math.round((width * picture.height) / picture.width));
  const pen = canvas.getContext("2d");
  if (!pen) throw new Error("This browser cannot draw");
  pen.drawImage(image, 0, 0, width, height);

  const size = Math.min(width, height * 1.4) / 100;
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  for (const pin of pins) {
    const [x, y] = [pin.x * width, pin.y * height];
    pen.fillStyle = "#2D2D2D";
    pen.font = `${size * 5}px sans-serif`;
    pen.fillText(pin.emoji, x, y);

    pen.font = `bold ${size * 2}px sans-serif`;
    const label = { width: pen.measureText(pin.name).width + size * 2.4, height: size * 3.2 };
    const top = y + size * 3.2;
    pen.beginPath();
    pen.roundRect(x - label.width / 2, top, label.width, label.height, label.height / 2);
    pen.fillStyle = pin.color;
    pen.fill();
    pen.lineWidth = size * 0.3;
    pen.strokeStyle = "#FFFFFF";
    pen.stroke();
    pen.fillStyle = "#2D2D2D";
    pen.fillText(pin.name, x, top + label.height / 2);
  }

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("No picture"))), "image/jpeg", 0.9)
  );
}

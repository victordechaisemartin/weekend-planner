/** The demo has nowhere to upload a picture, so it keeps the picture itself. */
export async function asDataUrl(picture: Blob): Promise<string> {
  let bytes = "";
  for (const byte of new Uint8Array(await picture.arrayBuffer())) bytes += String.fromCharCode(byte);
  return `data:${picture.type};base64,${btoa(bytes)}`;
}

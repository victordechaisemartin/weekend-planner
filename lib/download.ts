/** Offers a file that was made in the browser */
export function downloadFile(fileName: string, content: Blob) {
  const url = URL.createObjectURL(content);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  // Some phones read the file a little later.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

import type { Language } from "./weekend";

type Cell = string | number;

function cell(value: Cell): string {
  let text = String(value);
  // A name such as "=1+1" would run as a formula in Excel.
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",;\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** French versions of Excel expect semicolons between columns. */
export function toCsv(rows: Cell[][], language: Language): string {
  const separator = language === "fr" ? ";" : ",";
  return rows.map((row) => row.map(cell).join(separator)).join("\r\n");
}

export function downloadCsv(fileName: string, rows: Cell[][], language: Language) {
  // The first character tells Excel that accents are in UTF-8.
  const blob = new Blob(["﻿", toCsv(rows, language)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

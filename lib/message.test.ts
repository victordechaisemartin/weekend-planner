import { expect, it } from "vitest";
import { parseMessage } from "./message";

it("recognises headings, lists and plain text", () => {
  expect(parseMessage("FÊTE D'ÉTÉ\n\n🎒 Un duvet\nÀ bientôt !")).toEqual([
    { kind: "heading", text: "FÊTE D'ÉTÉ" },
    { kind: "blank" },
    { kind: "item", emoji: "🎒", text: "Un duvet" },
    { kind: "text", text: "À bientôt !" },
  ]);
});

it("does not take accents, digits or a lone emoji for a list", () => {
  expect(parseMessage("Écris-moi\n18 heures\n🌸").map((l) => l.kind)).toEqual(["text", "text", "text"]);
});

it("keeps emojis made of several parts together", () => {
  expect(parseMessage("👩‍🍳 En cuisine")[0]).toEqual({ kind: "item", emoji: "👩‍🍳", text: "En cuisine" });
});

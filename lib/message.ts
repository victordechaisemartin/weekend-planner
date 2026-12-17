// Announcements are plain text with two shortcuts: a line in capitals is a
// heading, and a line that starts with an emoji is a list item.

export type MessageLine =
  | { kind: "blank" }
  | { kind: "heading"; text: string }
  | { kind: "item"; emoji: string; text: string }
  | { kind: "text"; text: string };

const STARTS_WITH_EMOJI = /^(\p{Extended_Pictographic}\S*)\s+(.+)$/u;

export function parseMessage(message: string): MessageLine[] {
  return message.split("\n").map((raw) => {
    const line = raw.trim();
    if (!line) return { kind: "blank" };
    const item = line.match(STARTS_WITH_EMOJI);
    if (item) return { kind: "item", emoji: item[1], text: item[2] };
    if (/\p{Lu}/u.test(line) && !/\p{Ll}/u.test(line)) return { kind: "heading", text: line };
    return { kind: "text", text: line };
  });
}

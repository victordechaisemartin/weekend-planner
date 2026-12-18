import type { ReactNode } from "react";

type Person = { id: string; name: string };

/** Who is in a car or a tent, and the room that is left */
export default function PeopleList<T extends Person>({
  label,
  people,
  detail,
  left,
  remove,
}: {
  label: string;
  people: T[];
  /** Something to say after a name */
  detail?: (person: T) => ReactNode;
  /** "2 free seats", or nothing when it is full */
  left?: string;
  /** For those who may remove people */
  remove?: { label: (name: string) => string; allowed: (person: T) => boolean; onRemove: (person: T) => void };
}) {
  return (
    <ul aria-label={label} className="space-y-1">
      {people.map((p) => (
        <li key={p.id} className="flex items-center gap-2 py-0.5 text-sm text-ink">
          <span aria-hidden className="flex h-8 w-8 items-center justify-center rounded-full bg-sun/40 text-xs font-bold text-ink">
            ♦
          </span>
          <span className="min-w-0 flex-1 break-words">
            {p.name} {detail?.(p)}
          </span>
          {remove?.allowed(p) && (
            <button
              type="button"
              aria-label={remove.label(p.name)}
              onClick={() => remove.onRemove(p)}
              className="h-9 w-9 rounded-full text-ink/70 hover:bg-ink/10"
            >
              ✕
            </button>
          )}
        </li>
      ))}
      {left && (
        <li className="flex items-center gap-2 py-0.5 text-sm text-ink/70">
          <span
            aria-hidden
            className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-dashed border-ink/25"
          >
            +
          </span>
          {left}
        </li>
      )}
    </ul>
  );
}

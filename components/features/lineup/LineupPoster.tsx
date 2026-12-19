import type { Artist } from "@/lib/data";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { weekend } from "@/weekend.config";

/** One large card per artist, with the picture on the left then on the right */
export default function LineupPoster({ artists }: { artists: Artist[] }) {
  return (
    <div className="relative overflow-hidden bg-blush">
      <ul className="relative py-4">
        {artists.map((artist, i) => (
          <li
            key={artist.id}
            className={cn("rise flex items-center gap-5 px-5 py-6", i % 2 === 1 && "flex-row-reverse")}
          >
            <Portrait artist={artist} />
            <div className="min-w-0 flex-1 rounded-sticker border-3 border-ink shadow-sticker bg-white p-3 [container-type:inline-size]">
              <h2
                style={{ fontSize: nameSize(artist.name) }}
                className="break-words font-display uppercase leading-none tracking-tight text-ink"
              >
                {artist.name || "???"}
              </h2>
              {artist.alias && <p className="mt-1.5 break-words italic text-ink/75">{artist.alias}</p>}
              <hr className="my-3 border-ink/20" />
              <p className="break-words text-xs font-bold uppercase tracking-[0.15em] text-ink/75">
                {artist.name
                  ? artist.style && `${t.lineup.style} : ${artist.style}`
                  : `${weekend.emoji} ${t.lineup.secret}`}
              </p>
              {artist.name && !artist.revealed && (
                <p className="mt-2 inline-block rounded-full bg-cream/20 px-2.5 py-1 text-xs font-semibold text-ink">
                  🔒 {t.lineup.hiddenNote}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** As large as the longest word allows, so that words are never cut in two */
function nameSize(name: string): string {
  const longest = Math.max(1, ...name.split(/\s+/).map((word) => word.length));
  return `clamp(0.9rem, ${Math.floor(100 / (longest * 0.76))}cqw, 1.9rem)`;
}

function Portrait({ artist }: { artist: Artist }) {
  const size = "w-[42%] max-w-[240px] shrink-0";
  if (artist.photo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={artist.photo} alt="" className={cn(size, "rounded-sticker border-3 border-ink object-contain")} />;
  }
  return (
    <div
      aria-hidden
      className={cn(
        size,
        "flex aspect-square items-center justify-center rounded-sticker border-3 border-ink text-5xl",
        artist.name ? "bg-white" : "bg-sun"
      )}
    >
      {artist.name ? weekend.lineup?.emoji : <span className="font-display text-ink/40">?</span>}
    </div>
  );
}

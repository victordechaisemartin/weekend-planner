import type { CSSProperties } from "react";

/**
 * Splits a title into letters that drop in one after another, with the
 * extruded shadow trailing long behind each letter and settling as it lands.
 * Screen readers get the plain text once; the letters are hidden from them.
 * The animation lives in globals.css (.drop-letter) and is skipped when the
 * phone asks for reduced motion.
 */
export default function DropLetters({ text, step = 45 }: { text: string; step?: number }) {
  const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
  let index = 0;
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {text.split(/(\s+)/).map((word, w) =>
          /^\s+$/.test(word) || word === "" ? (
            word
          ) : (
            // Letters of one word stay on the same line
            <span key={w} className="inline-block whitespace-nowrap">
              {Array.from(segmenter.segment(word), ({ segment }) => (
                <span
                  key={index}
                  className="drop-letter"
                  style={{ "--drop-delay": `${index++ * step}ms` } as CSSProperties}
                >
                  {segment}
                </span>
              ))}
            </span>
          )
        )}
      </span>
    </>
  );
}

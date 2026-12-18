"use client";

import { useState, type ReactNode } from "react";
import { TransformComponent, TransformWrapper } from "react-zoom-pan-pinch";
import type { Picture, Pin } from "@/lib/data";
import { t } from "@/lib/i18n";
import MapPicture, { PinMark, pinStyle } from "./MapPicture";

const button =
  "press flex h-10 w-10 items-center justify-center rounded-full border-3 border-ink bg-white text-lg font-bold text-ink shadow-sticker disabled:opacity-40 disabled:translate-x-0 disabled:translate-y-0 disabled:shadow-sticker";

/** The venue, to look at closely with two fingers, a trackpad or the buttons */
export default function SiteMap({
  picture,
  pins,
  children,
}: {
  picture: Picture;
  pins: Pin[];
  /** Shown next to the buttons */
  children?: ReactNode;
}) {
  const [zoom, setZoom] = useState(1);
  const isWhole = zoom < 1.01;

  return (
    <TransformWrapper
      minScale={1}
      maxScale={6}
      // One finger and the mouse wheel scroll the page until the map is larger than its frame.
      panning={{ disabled: isWhole, velocityDisabled: true }}
      wheel={{ wheelDisabled: true }}
      onTransform={(_, state) => setZoom(state.scale)}
    >
      {({ zoomIn, zoomOut, resetTransform }) => (
        <>
          <TransformComponent
            wrapperStyle={{ width: "100%", touchAction: isWhole ? "pan-y" : "none" }}
            wrapperClass="rounded-sticker border-3 border-ink shadow-sticker"
            contentStyle={{ width: "100%" }}
          >
            <MapPicture picture={picture}>
              <ul aria-label={t.siteMap.label}>
                {pins.map((pin) => (
                  <li key={pin.id} className="absolute" style={pinStyle(pin, zoom)}>
                    <PinMark pin={pin} />
                  </li>
                ))}
              </ul>
            </MapPicture>
          </TransformComponent>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <button type="button" aria-label={t.siteMap.zoomIn} onClick={() => zoomIn()} className={button}>
              +
            </button>
            <button
              type="button"
              aria-label={t.siteMap.zoomOut}
              disabled={isWhole}
              onClick={() => zoomOut()}
              className={button}
            >
              −
            </button>
            <button
              type="button"
              aria-label={t.siteMap.wholeMap}
              disabled={isWhole}
              onClick={() => resetTransform()}
              className={button}
            >
              ↺
            </button>
            {children}
          </div>
        </>
      )}
    </TransformWrapper>
  );
}

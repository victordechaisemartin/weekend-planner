"use client";

import { useState } from "react";
import { EXAMPLE_PINS, SITE_MAP_IMAGE, type SitePin } from "@/lib/example/site-map";
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch";

// ── types & data ──────────────────────────────────────────────

// ── LabelPill ─────────────────────────────────────────────────

function LabelPill({ name, color, yOffset }: {
  name:    string;
  color:   string;
  yOffset: number;
}) {
  const charWidth = 140;
  const pillW     = name.length * charWidth + 140;
  const pillH     = 200;
  const pillR     = 100;

  return (
    <g transform={`translate(0, ${yOffset})`}>
      <rect
        x={-pillW / 2}
        y={0}
        width={pillW}
        height={pillH}
        rx={pillR}
        ry={pillR}
        fill={color}
        opacity={1}
        stroke="white"
        strokeWidth={12}
        style={{ filter: "drop-shadow(0 6px 12px rgba(0,0,0,0.4))" }}
      />
      <text
        x={0}
        y={pillH / 2}
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize={180}
        fontWeight="800"
        fill="white"
        style={{ textShadow: "0 2px 4px rgba(0,0,0,0.3)" }}
      >
        {name}
      </text>
    </g>
  );
}

// ── PinGroup ──────────────────────────────────────────────────

function PinGroup({ pin, scale }: { pin: SitePin; scale: number }) {
  const ICON_SIZE = 900;

  return (
    <g
      transform={`translate(${pin.x}, ${pin.y})`}
      style={{ pointerEvents: "auto", cursor: "pointer" }}
    >
      {/* Counter-scale: keeps visual size constant while zooming */}
      <g transform={`scale(${1 / scale})`}>

        {/* Pulsing ring — highlighted pins only */}
        {pin.highlighted && (
          <circle
            r={ICON_SIZE * 0.7}
            fill="none"
            stroke="#F4A7B9"
            strokeWidth={40}
            opacity={0.5}
          >
            <animate
              attributeName="r"
              values={`${ICON_SIZE * 0.6};${ICON_SIZE * 1.0};${ICON_SIZE * 0.6}`}
              dur="2s"
              repeatCount="indefinite"
            />
            <animate
              attributeName="opacity"
              values="0.5;0;0.5"
              dur="2s"
              repeatCount="indefinite"
            />
          </circle>
        )}

        {/* Icon (PNG) or emoji */}
        {pin.icon ? (
          <image
            href={pin.icon}
            x={-ICON_SIZE / 2}
            y={-ICON_SIZE}
            width={ICON_SIZE}
            height={ICON_SIZE}
          />
        ) : (
          <>
            {/* White halo behind emoji */}
            <text
              x={0}
              y={-(ICON_SIZE * 0.1)}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize={ICON_SIZE * 0.85}
              style={{
                paintOrder:     "stroke",
                stroke:         "white",
                strokeWidth:    60,
                strokeLinejoin: "round",
                fill:           "transparent",
              }}
            >
              {pin.emoji}
            </text>
            {/* Emoji on top */}
            <text
              x={0}
              y={-(ICON_SIZE * 0.1)}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize={ICON_SIZE * 0.85}
            >
              {pin.emoji}
            </text>
          </>
        )}

        {/* Label pill anchored just below the icon */}
        <LabelPill
          name={pin.name}
          color={pin.labelColor}
          yOffset={ICON_SIZE * 0.15}
        />

      </g>
    </g>
  );
}

// ── SiteMap ────────────────────────────────────────────

export default function SiteMap() {
  const [currentScale, setCurrentScale] = useState(1);

  return (
    <div className="relative w-full overflow-hidden">
      <TransformWrapper
        initialScale={1}
        minScale={0.5}
        maxScale={6}
        centerOnInit={true}
        wheel={{ disabled: false, step: 0.1 }}
        pinch={{ disabled: false }}
        doubleClick={{ disabled: false }}
        onTransform={(_, state) => setCurrentScale(state.scale)}
        panning={{ velocityDisabled: true }}
      >
        {({ zoomIn, zoomOut, resetTransform }) => (
          <>
            <TransformComponent
              wrapperStyle={{ width: "100%" }}
              contentStyle={{ width: "100%" }}
            >
              {/*
                Single SVG containing both the map image and all pins.
                One coordinate system (0 0 9355 6616) shared by everything —
                perfect alignment on every screen size and device pixel ratio.
              */}
              <svg
                viewBox="0 0 9355 6616"
                xmlns="http://www.w3.org/2000/svg"
                style={{
                  width:       "100%",
                  height:      "auto",
                  display:     "block",
                  touchAction: "none",
                }}
              >
                <image
                  href={SITE_MAP_IMAGE}
                  x={0}
                  y={0}
                  width={9355}
                  height={6616}
                  preserveAspectRatio="xMidYMid meet"
                  style={{ imageRendering: "auto" }}
                />

                {EXAMPLE_PINS.map((pin) => (
                  <PinGroup
                    key={pin.name}
                    pin={pin}
                    scale={currentScale}
                  />
                ))}
              </svg>
            </TransformComponent>

            {/* Zoom controls — outside TransformComponent so they don't pan */}
            <div className="absolute bottom-4 right-4 flex flex-col gap-2 z-10">
              <button
                onClick={() => zoomIn()}
                className="w-8 h-8 bg-white/90 rounded-full shadow text-charcoal font-bold text-lg flex items-center justify-center"
              >
                +
              </button>
              <button
                onClick={() => zoomOut()}
                className="w-8 h-8 bg-white/90 rounded-full shadow text-charcoal font-bold text-lg flex items-center justify-center"
              >
                −
              </button>
              <button
                onClick={() => resetTransform()}
                className="w-8 h-8 bg-white/90 rounded-full shadow text-sm text-charcoal flex items-center justify-center"
              >
                ↺
              </button>
            </div>
          </>
        )}
      </TransformWrapper>
    </div>
  );
}

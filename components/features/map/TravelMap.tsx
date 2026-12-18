"use client";

// Leaflet needs a browser: load this file with next/dynamic and ssr: false.
import { Fragment, useEffect, useMemo, useState, type ReactNode } from "react";
import L from "leaflet";
import {
  CircleMarker,
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  Tooltip,
  useMap,
  useMapEvents,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import "./travel-map.css";
import { SeatsBadge } from "@/components/features/cars/CarCard";
import { freeSeats, type Bike, type Car } from "@/lib/data";
import { departure, t } from "@/lib/i18n";
import { TILES } from "@/lib/map-services";
import { fanOut, type Journey } from "@/lib/travel-map";
import { weekend } from "@/weekend.config";

const DESTINATION: [number, number] = [weekend.place.lat, weekend.place.lng];

// Toybox palette: sun / violet / tomato, with ink lines
const COLORS = [
  { fill: "#FFD23F", line: "#1A1A2E" },
  { fill: "#7B5CFF", line: "#1A1A2E" },
  { fill: "#D2381C", line: "#1A1A2E" },
];

function icon(emoji: string, color: string, size: number, { x, y } = { x: 0, y: 0 }) {
  return L.divIcon({
    className: "",
    // Hidden from screen readers, which read the marker's title instead
    html: `<span aria-hidden="true" style="display:flex;align-items:center;justify-content:center;width:${size}px;height:${size}px;border-radius:50%;background:${color};border:3px solid #1A1A2E;box-shadow:3px 3px 0 #1A1A2E;font-size:${size / 2}px">${emoji}</span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2 - x, size / 2 - y],
    popupAnchor: [x, y - size / 2],
    tooltipAnchor: [x, y],
  });
}

type Props = {
  journeys: Journey[];
  me: string | null;
  busy: boolean;
  onJoin: (carId: string) => void;
};

export default function TravelMap(props: Props) {
  const { journeys } = props;
  const points = journeys.flatMap((j) => [j.start, ...j.stops.map((s) => s.point)]);
  const home = useMemo(() => icon(weekend.emoji, "#FFD23F", 44), []);

  return (
    <MapContainer center={DESTINATION} zoom={6} zoomSnap={0.5} className="travel-map h-full w-full">
      <TileLayer url={TILES.url} attribution={TILES.attribution} maxZoom={TILES.maxZoom} />
      <ShowAll points={[DESTINATION, ...points]} />

      <Journeys {...props} />

      <Marker position={DESTINATION} icon={home} title={weekend.name} zIndexOffset={1000}>
        <Tooltip permanent direction="top" offset={[0, -22]}>
          {weekend.name}
        </Tooltip>
        <Popup>
          <Details title={weekend.place.name}>
            <div>{weekend.place.address}</div>
          </Details>
        </Popup>
      </Marker>
    </MapContainer>
  );
}

function Journeys({ journeys, me, busy, onJoin }: Props) {
  const map = useMap();
  const [zoom, setZoom] = useState(() => map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  const shifts = fanOut(journeys.map((j) => map.project(j.start, zoom)));

  return (
    <>
      {journeys.map((j, i) => {
        const color = COLORS[i % COLORS.length];
        // Names point away from the event, where the lines meet.
        const south = j.start[0] < DESTINATION[0];
        const name = j.kind === "car" ? t.travel.carOf(j.car.driver.name) : j.bike.rider.name;
        return (
          <Fragment key={j.id}>
            <Polyline
              positions={[j.start, ...j.stops.map((s) => s.point), DESTINATION]}
              pathOptions={{ color: color.line, weight: 3, dashArray: "8 8", opacity: 0.8 }}
              interactive={false}
            />
            {j.stops.map((stop) => (
              <CircleMarker
                key={stop.number}
                center={stop.point}
                radius={7}
                pathOptions={{ fillColor: color.fill, fillOpacity: 1, color: color.line, weight: 2 }}
              >
                <Tooltip direction="top">
                  {t.travel.stop(stop.number)} · {stop.address}
                </Tooltip>
              </CircleMarker>
            ))}
            <Marker
              position={j.start}
              title={name}
              icon={icon(j.kind === "car" ? "🚗" : "🚲", color.fill, 36, shifts[i])}
            >
              <Tooltip
                permanent
                direction={south ? "bottom" : "top"}
                offset={[0, south ? 18 : -18]}
                className="name"
              >
                {j.kind === "car" ? j.car.driver.name : j.bike.rider.name}
              </Tooltip>
              <Popup>
                {j.kind === "car" ? (
                  <CarDetails car={j.car} me={me} busy={busy} onJoin={() => onJoin(j.car.id)} />
                ) : (
                  <BikeDetails bike={j.bike} />
                )}
              </Popup>
            </Marker>
          </Fragment>
        );
      })}
    </>
  );
}

/** Frames every journey, and again only when one of them moves. */
function ShowAll({ points }: { points: [number, number][] }) {
  const map = useMap();
  const key = JSON.stringify(points);
  useEffect(() => {
    map.fitBounds(L.latLngBounds(JSON.parse(key)), { paddingTopLeft: [50, 60], paddingBottomRight: [50, 45], maxZoom: 10, animate: false });
  }, [map, key]);
  return null;
}

function CarDetails({ car, me, busy, onJoin }: { car: Car; me: string | null; busy: boolean; onJoin: () => void }) {
  const free = freeSeats(car);
  const isDriver = car.driver.id === me;
  const isInside = car.passengers.some((p) => p.id === me);
  return (
    <Details title={t.travel.carOf(car.driver.name)}>
      <div>{car.from.address}</div>
      <div className="font-extrabold">{departure(car.departsAt)}</div>
      <div className="pt-1">
        <SeatsBadge free={free} />
      </div>
      {isDriver && <div className="font-bold">{t.travel.yourCar}</div>}
      {isInside && <div className="font-bold">{t.travel.inside}</div>}
      {me && !isDriver && !isInside && free > 0 && (
        <button
          type="button"
          disabled={busy}
          onClick={onJoin}
          className="mt-2 w-full rounded-full border-2 border-ink bg-violet py-1.5 text-xs font-bold text-white disabled:opacity-40"
        >
          {t.travel.join}
        </button>
      )}
    </Details>
  );
}

function BikeDetails({ bike }: { bike: Bike }) {
  return (
    <Details title={bike.rider.name}>
      {bike.model && <div>{bike.model}</div>}
      {bike.from && <div>{bike.from.address}</div>}
      {bike.departsAt && <div className="font-extrabold">{departure(bike.departsAt)}</div>}
      {bike.note && <div>{bike.note}</div>}
    </Details>
  );
}

function Details({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-w-[170px] space-y-1 break-words text-xs text-ink/80">
      <div className="pr-4 text-sm font-bold text-ink">{title}</div>
      {children}
    </div>
  );
}

// Departure times are typed and shown on the clock of the event's time zone, so
// everyone reads the hour that the driver wrote.

/** How far the zone's clock is ahead of UTC at that moment, in milliseconds */
function offsetAt(instant: number, timeZone: string): number {
  const { year, month, day, hour, minute } = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(instant)
      .map((part) => [part.type, part.value])
  );
  return Date.parse(`${year}-${month}-${day}T${hour}:${minute}:00Z`) - instant;
}

/** "2027-06-18" and "10:00" on the event's clock → an instant, or null if unusable */
export function toInstant(date: string, time: string, timeZone: string): string | null {
  // Browsers read some malformed dates as a day in 2000 instead of refusing them.
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return null;
  const asUtc = Date.parse(`${date}T${time}:00Z`);
  if (Number.isNaN(asUtc)) return null;
  // The second pass settles times close to a clock change.
  let instant = asUtc - offsetAt(asUtc, timeZone);
  instant = asUtc - offsetAt(instant, timeZone);
  return new Date(instant).toISOString();
}

/** The opposite: what to put in the date and time fields */
export function fromInstant(iso: string, timeZone: string): { date: string; time: string } {
  const instant = Math.floor(Date.parse(iso) / 60_000) * 60_000;
  const local = new Date(instant + offsetAt(instant, timeZone)).toISOString();
  return { date: local.slice(0, 10), time: local.slice(11, 16) };
}

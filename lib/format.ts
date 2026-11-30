/** French formatting helpers shared by server and client code. */

function dateAtNoonUtc(isoDay: string): Date {
  return new Date(`${isoDay}T12:00:00Z`);
}

/** "samedi 19 décembre 2026" */
export function formatLongDate(isoDay: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(dateAtNoonUtc(isoDay));
}

/** { weekday: "Samedi", day: "19", month: "Décembre", year: "2026" } */
export function dateParts(isoDay: string) {
  const d = dateAtNoonUtc(isoDay);
  const part = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("fr-FR", { ...o, timeZone: "UTC" }).format(d);
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  return {
    weekday: cap(part({ weekday: "long" })),
    day: part({ day: "numeric" }),
    month: cap(part({ month: "long" })),
    year: part({ year: "numeric" }),
  };
}

/** "10:00" → "10 h 00" (typographie française, espaces insécables fines). */
export function formatTime(time: string | null | undefined): string {
  if (!time) return "";
  const [h, m] = time.split(":");
  return `${Number(h)} h ${m}`;
}

/** "19 · 12 · 2026" */
export function formatDotDate(isoDay: string): string {
  const [y, m, d] = isoDay.split("-");
  return `${d} · ${m} · ${y}`;
}

/** Event instant as a UTC timestamp, from a local date/time in an IANA zone. */
export function eventTimestamp(isoDay: string, time: string, timeZone: string): number {
  const guess = Date.parse(`${isoDay}T${time}:00Z`);
  const local = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(new Date(guess));
  const get = (t: string) => Number(local.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"));
  return guess - (asUtc - guess);
}

export function formatDateTime(value: Date | string | null | undefined): string {
  if (!value) return "—";
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Lome",
  }).format(new Date(value));
}

export function coupleNames(s: { brideFirstName: string; groomFirstName: string }): string {
  return `${s.brideFirstName} & ${s.groomFirstName}`;
}

export function mapsSearchUrl(s: { venueName: string; venueCity: string; mapsUrl: string }): string {
  if (s.mapsUrl) return s.mapsUrl;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${s.venueName}, Avédji, ${s.venueCity}`)}`;
}

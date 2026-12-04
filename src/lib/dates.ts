/**
 * Safe date helpers. A missing or malformed value must never turn into
 * 1 Jan 1970 (what `new Date(null)` / `new Date(0)` gives) or crash the page
 * (Intl throws on an invalid Date).
 */
export function parseDate(value: string | number | Date | null | undefined): Date | null {
  if (value === null || value === undefined || value === "") return null;
  const d = value instanceof Date ? value : new Date(value);
  const ms = d.getTime();
  if (Number.isNaN(ms) || ms <= 0) return null;
  return d;
}

/** "YYYY-MM" of a date as seen in the given time zone (e.g. the school's). */
export function monthKey(value: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    timeZone,
  }).formatToParts(value);
  const y = parts.find((p) => p.type === "year")?.value ?? "0000";
  const m = parts.find((p) => p.type === "month")?.value ?? "00";
  return `${y}-${m}`;
}

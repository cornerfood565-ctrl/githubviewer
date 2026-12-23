/**
 * Convert a wall-clock date+time in an IANA timezone to a UTC ISO string.
 * Uses Intl to resolve the zone offset for that date (handles DST).
 */
export function zonedToUtc(dateStr: string, timeStr: string, timeZone: string): Date {
  // Interpret the wall-clock time as if it were UTC, then subtract the offset.
  const asUtc = Date.parse(`${dateStr}T${timeStr}:00Z`);
  const offsetMs = tzOffsetMs(new Date(asUtc), timeZone);
  return new Date(asUtc - offsetMs);
}
function tzOffsetMs(date: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
  }).formatToParts(date).reduce<Record<string, string>>((acc, p) => ({ ...acc, [p.type]: p.value }), {});
  const asUtc = Date.parse(`${parts.year}-${parts.month}-${parts.day}T${parts.hour === "24" ? "00" : parts.hour}:${parts.minute}:${parts.second}Z`);
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}
export function advanceReminder(currentIso: string, frequency: "once" | "daily" | "weekly" | "monthly"): string | null {
  if (frequency === "once") return null;
  const d = new Date(currentIso);
  if (frequency === "daily") d.setUTCDate(d.getUTCDate() + 1);
  if (frequency === "weekly") d.setUTCDate(d.getUTCDate() + 7);
  if (frequency === "monthly") d.setUTCMonth(d.getUTCMonth() + 1);
  return d.toISOString();
}
export const COMMON_TIMEZONES = [
  "UTC", "Asia/Kolkata", "Asia/Singapore", "Asia/Tokyo", "Asia/Dubai",
  "Europe/London", "Europe/Paris", "Europe/Berlin", "America/New_York",
  "America/Chicago", "America/Denver", "America/Los_Angeles", "America/Toronto",
  "Australia/Sydney", "Pacific/Auckland",
];

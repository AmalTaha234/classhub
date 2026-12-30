// The week a report covers: Monday 00:00 to the next Monday 00:00, Cairo time,
// named like "2027-W01" (ISO week numbers).
const ZONE = "Africa/Cairo";

/** Cairo's offset from UTC, in minutes, at a moment (it changes with summer time). */
function cairoOffsetMinutes(at: Date): number {
  const name = new Intl.DateTimeFormat("en-US", { timeZone: ZONE, timeZoneName: "shortOffset" })
    .formatToParts(at).find((p) => p.type === "timeZoneName")?.value ?? "GMT+2";
  const m = name.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/);
  if (!m) return 0;
  return (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3] ?? 0));
}

/** The UTC moment of 00:00 in Cairo on a calendar day. */
function cairoMidnight(year: number, month: number, day: number): Date {
  const guess = new Date(Date.UTC(year, month - 1, day));
  return new Date(guess.getTime() - cairoOffsetMinutes(guess) * 60_000);
}

function cairoDate(at: Date): { year: number; month: number; day: number; weekday: number } {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
    timeZone: ZONE, year: "numeric", month: "2-digit", day: "2-digit", weekday: "short",
  }).formatToParts(at).map((p) => [p.type, p.value]));
  const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  return { year: +parts.year, month: +parts.month, day: +parts.day, weekday: weekdays.indexOf(parts.weekday) };
}

function isoWeek(year: number, month: number, day: number): string {
  const d = new Date(Date.UTC(year, month - 1, day));
  const weekday = (d.getUTCDay() + 6) % 7; // Monday = 0
  d.setUTCDate(d.getUTCDate() - weekday + 3); // the Thursday of this week decides the year
  const firstThursday = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  const week = 1 + Math.round(((d.getTime() - firstThursday.getTime()) / 86_400_000 - 3 + ((firstThursday.getUTCDay() + 6) % 7)) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

/**
 * The week that is ending: on Sunday evening that is the current week (Monday to
 * now); on any other day it is the last full week.
 */
export function reportWeek(now: Date = new Date()): { period: string; from: Date; to: Date } {
  const today = cairoDate(now);
  const back = today.weekday === 6 ? 6 : today.weekday + 7; // Sunday reports its own week
  const monday = new Date(Date.UTC(today.year, today.month - 1, today.day - back));
  const y = monday.getUTCFullYear(), m = monday.getUTCMonth() + 1, d = monday.getUTCDate();
  const nextMonday = new Date(Date.UTC(y, m - 1, d + 7));
  return {
    period: isoWeek(y, m, d),
    from: cairoMidnight(y, m, d),
    to: cairoMidnight(nextMonday.getUTCFullYear(), nextMonday.getUTCMonth() + 1, nextMonday.getUTCDate()),
  };
}

/** Tomorrow in Cairo: "2027-01-05", from its 00:00 to the next 00:00 (for reminders). */
export function reminderDay(now: Date = new Date()): { day: string; from: Date; to: Date } {
  const today = cairoDate(now);
  const t = new Date(Date.UTC(today.year, today.month - 1, today.day + 1));
  const y = t.getUTCFullYear(), m = t.getUTCMonth() + 1, d = t.getUTCDate();
  const after = new Date(Date.UTC(y, m - 1, d + 1));
  return {
    day: `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
    from: cairoMidnight(y, m, d),
    to: cairoMidnight(after.getUTCFullYear(), after.getUTCMonth() + 1, after.getUTCDate()),
  };
}

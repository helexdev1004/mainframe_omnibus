// Days are "YYYY-MM-DD" strings, which sort and compare as text.

/** Today's date where the omnibus is run from (Central European Time). */
export function todayIn(now: Date, timeZone = "Europe/Brussels") {
  // the Canadian English format is YYYY-MM-DD
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

const toUtc = (day: string) => new Date(`${day}T00:00:00Z`);
const fromUtc = (date: Date) => date.toISOString().slice(0, 10);

export function isDay(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = toUtc(value);
  return !Number.isNaN(date.getTime()) && fromUtc(date) === value;
}

export function addDays(day: string, count: number) {
  const date = toUtc(day);
  date.setUTCDate(date.getUTCDate() + count);
  return fromUtc(date);
}

/** Whole days from `from` to `to`; negative when `to` is earlier. */
export const daysBetween = (from: string, to: string) =>
  Math.round((toUtc(to).getTime() - toUtc(from).getTime()) / 86_400_000);

/** The first day of the month `offset` months after the month of `day`. */
export function monthStart(day: string, offset = 0) {
  const date = toUtc(day);
  return fromUtc(new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + offset, 1)));
}

/** 0 = Sunday … 6 = Saturday */
export const weekday = (day: string) => toUtc(day).getUTCDay();

/** The day `count` working days (Monday to Friday) after `day`: Friday + 2 is Tuesday. */
export function addWorkingDays(day: string, count: number) {
  let result = day;
  for (let left = count; left > 0; ) {
    result = addDays(result, 1);
    if (weekday(result) !== 0 && weekday(result) !== 6) left--;
  }
  return result;
}

/* ------------------------------------------------------------------ */
/* A wave's four dates, and where a wave stands between them           */
/* ------------------------------------------------------------------ */
export type WaveDates = {
  /** questions to be received by (the last day they can be sent or changed) */
  questionsDue: string;
  fieldworkStart: string;
  fieldworkEnd: string;
  /** data and data tabulations delivered */
  deliveryDate: string;
};

export type Phase = "open" | "closed" | "field" | "processing" | "delivered";

export function phaseOf(wave: WaveDates, today: string): Phase {
  if (today <= wave.questionsDue) return "open";
  if (today < wave.fieldworkStart) return "closed";
  if (today <= wave.fieldworkEnd) return "field";
  if (today < wave.deliveryDate) return "processing";
  return "delivered";
}

/** The four dates must follow one another. Returns the first one out of order. */
export function datesOutOfOrder(wave: WaveDates): keyof WaveDates | null {
  if (wave.fieldworkStart <= wave.questionsDue) return "fieldworkStart";
  if (wave.fieldworkEnd < wave.fieldworkStart) return "fieldworkEnd";
  if (wave.deliveryDate <= wave.fieldworkEnd) return "deliveryDate";
  return null;
}

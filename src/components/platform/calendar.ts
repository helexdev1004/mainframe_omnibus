import { addDays, weekday } from "@/platform/core/dates";

// The arithmetic of a month calendar. Weeks start on Monday, as they do
// across Europe. Days are "YYYY-MM-DD", months "YYYY-MM".

export function shiftMonth(month: string, delta: number) {
  const [year, number] = month.split("-").map(Number);
  return new Date(Date.UTC(year, number - 1 + delta, 1)).toISOString().slice(0, 7);
}

/** The days a month's grid shows: whole weeks, from Monday to Sunday. */
export function monthGrid(month: string) {
  const first = `${month}-01`;
  let day = addDays(first, -((weekday(first) + 6) % 7));
  const days: string[] = [];
  while (days.length < 42) {
    days.push(day);
    day = addDays(day, 1);
    // stop at the end of the week in which the month ends
    if (days.length % 7 === 0 && day > first && day.slice(0, 7) !== month) break;
  }
  return days;
}

/** Monday to Sunday, abbreviated, in a language. */
export function weekdayNames(locale: string, style: "short" | "narrow" = "short") {
  const format = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : locale, { weekday: style, timeZone: "UTC" });
  // 2024-01-01 was a Monday
  return Array.from({ length: 7 }, (_, index) => format.format(new Date(Date.UTC(2024, 0, 1 + index))));
}

/** "December 2026", capitalised as a heading. */
export function monthTitle(month: string, locale: string) {
  const text = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : locale, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${month}-15T00:00:00Z`));
  return text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);
}

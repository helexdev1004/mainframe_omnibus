// Money, numbers and dates as text. Used by the pages and by the emails.

// French separates thousands with a narrow no-break space, which the site's
// font has no glyph for: the ordinary no-break space looks the same.
const tidy = (text: string) => text.replace(/\u202f/g, "\u00a0");

/**
 * A price in a language. English follows the client's own way of writing
 * prices ("470.00 €"); the other languages follow their conventions.
 */
export function money(cents: number, locale: string) {
  if (locale === "en") {
    const [whole, decimals] = (cents / 100).toFixed(2).split(".");
    return `${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}.${decimals} €`;
  }
  return tidy(new Intl.NumberFormat(locale, { style: "currency", currency: "EUR" }).format(cents / 100));
}

/** "1,000" – a count, the way the language writes it. */
export const number = (value: number, locale: string) =>
  tidy(new Intl.NumberFormat(locale).format(value));

// English dates are written the European way: 14 December 2026
const dates = (locale: string) => (locale === "en" ? "en-GB" : locale);

const utc = (day: string) => new Date(`${day.slice(0, 10)}T00:00:00Z`);

const capitalise = (text: string, locale: string) =>
  text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);

/** "18 January 2027" */
export const longDate = (day: string, locale: string) =>
  new Intl.DateTimeFormat(dates(locale), {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(utc(day));

/** "18 Jan 2027" */
export const shortDate = (day: string, locale: string) =>
  new Intl.DateTimeFormat(dates(locale), {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(utc(day));

/** "18 Jan" */
export const dayMonth = (day: string, locale: string) =>
  new Intl.DateTimeFormat(dates(locale), { day: "numeric", month: "short", timeZone: "UTC" }).format(utc(day));

/** "Mon" */
export const weekdayName = (day: string, locale: string) =>
  new Intl.DateTimeFormat(dates(locale), { weekday: "short", timeZone: "UTC" }).format(utc(day));

/** The month of a day: as a heading ("January"), and as it reads in a sentence ("janvier"). */
export function monthOf(day: string, locale: string) {
  const inText = new Intl.DateTimeFormat(dates(locale), { month: "long", timeZone: "UTC" }).format(utc(day));
  return { name: capitalise(inText, locale), inText, year: day.slice(0, 4), key: day.slice(0, 7) };
}

/** "January 2027" */
export function monthYear(day: string, locale: string) {
  const month = monthOf(day, locale);
  return `${month.name} ${month.year}`;
}

/** A moment, for logs and lists: "18 Jan 2027, 09:30" in the reader's time zone. */
export const dateTime = (iso: string, locale: string) =>
  new Intl.DateTimeFormat(dates(locale), {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));

/**
 * A meeting's time, in the team's time zone and the reader's language:
 * "Tuesday 15 December 2026 at 09:30 CET".
 */
export const meetingTime = (iso: string, locale: string) =>
  new Intl.DateTimeFormat(dates(locale), {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Brussels",
    timeZoneName: "short",
  }).format(new Date(iso));
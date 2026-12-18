import { fill } from "@/i18n/fill";
import type { Dictionary } from "@/i18n";
import type { Wave } from "@/platform/core/types";
import { money, monthOf, shortDate } from "@/platform/format";

// Waves as the public pages show them: grouped by month, with every text
// already written out. Built on the server for the static HTML and again in
// the browser once the live schedule has loaded – from the same function, so
// the two agree.

export type WaveView = {
  id: string;
  /** market code */
  code: string;
  country: string;
  type: Wave["type"];
  /** "From 470.00 € for 3 questions" */
  price: string;
  /** "Questions by 14 Dec 2026" */
  deadline: string;
  /** "December 2026" */
  when: string;
};

export type MonthView = {
  /** "2026-12" */
  key: string;
  /** as a heading: "December" */
  month: string;
  /** inside a sentence: "décembre" */
  monthInText: string;
  year: string;
  waves: WaveView[];
};

type Copy = Pick<Dictionary, "price" | "wavesLive">;

/** A wave's price in one line. */
export function priceLine(wave: Wave, t: Dictionary["price"], locale: string) {
  if (wave.basePriceCents === 0) {
    // "Free · 5 questions": a free wave's first questions cost nothing
    return fill(t.freeFor, { count: String(wave.maxQuestions ?? wave.includedQuestions) });
  }
  return fill(t.from, {
    price: money(wave.basePriceCents, locale),
    count: String(wave.includedQuestions),
  });
}

type BookedTerms = { questions: number; includedQuestions: number; extraPriceCents: number };
type BookedCopy = Pick<
  Dictionary["portal"]["card"],
  "includedLeft" | "freeLeft" | "extraEach" | "includedThen" | "freeThen"
>;

/**
 * For a wave the team has booked: what more questions cost. While the
 * questions the price includes are not all used, how many are left ("Questions
 * still included in your price: 1"); and the price of each one after them
 * ("Each additional question: 95.00 €"). As separate lines.
 */
export function bookedNotes(
  booking: BookedTerms,
  wave: Pick<Wave, "basePriceCents">,
  t: Pick<BookedCopy, "includedLeft" | "freeLeft" | "extraEach">,
  locale: string,
): string[] {
  const left = booking.includedQuestions - booking.questions;
  const notes: string[] = [];
  if (left > 0) notes.push(fill(wave.basePriceCents === 0 ? t.freeLeft : t.includedLeft, { count: String(left) }));
  // (the old kind of free wave: nothing costs anything)
  if (booking.extraPriceCents > 0) notes.push(fill(t.extraEach, { price: money(booking.extraPriceCents, locale) }));
  return notes;
}

/** The same in one short line, for a small card: "1 more included, then 95.00 € each". */
export function bookedShort(booking: BookedTerms, wave: Pick<Wave, "basePriceCents">, t: BookedCopy, locale: string) {
  const left = booking.includedQuestions - booking.questions;
  if (left > 0 && booking.extraPriceCents > 0) {
    return fill(wave.basePriceCents === 0 ? t.freeThen : t.includedThen, {
      count: String(left),
      price: money(booking.extraPriceCents, locale),
    });
  }
  return bookedNotes(booking, wave, t, locale)[0] ?? null;
}

export function toWaveView(
  wave: Wave,
  locale: string,
  names: Record<string, string>,
  t: Copy,
): WaveView {
  const month = monthOf(wave.fieldworkStart, locale);
  return {
    id: wave.id,
    code: wave.market,
    country: names[wave.market] ?? wave.market.toUpperCase(),
    type: wave.type,
    price: priceLine(wave, t.price, locale),
    deadline: fill(t.wavesLive.deadline, { date: shortDate(wave.questionsDue, locale) }),
    when: `${month.name} ${month.year}`,
  };
}

/** The waves that can still be booked, by the month their fieldwork starts in. */
export function toMonthViews(
  waves: Wave[],
  locale: string,
  names: Record<string, string>,
  t: Copy,
): MonthView[] {
  const months = new Map<string, MonthView>();
  for (const wave of waves) {
    if (wave.phase !== "open") continue;
    const month = monthOf(wave.fieldworkStart, locale);
    if (!months.has(month.key)) {
      months.set(month.key, {
        key: month.key,
        month: month.name,
        monthInText: month.inText,
        year: month.year,
        waves: [],
      });
    }
    months.get(month.key)!.waves.push(toWaveView(wave, locale, names, t));
  }
  return [...months.values()].sort((a, b) => a.key.localeCompare(b.key));
}

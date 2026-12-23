/** How many waves the homepage's "Upcoming omnibus waves" lists; the rest are behind "More markets". */
export const UPCOMING_SHOWN = 6;

/**
 * The homepage's list: the waves that can still be booked, the soonest
 * fieldwork first, cut to the first few. It is one list, not one per month:
 * a month with few waves is followed by the next month's.
 */
export function nextOpenWaves<T extends { phase: string; fieldworkStart: string }>(
  waves: T[],
  count = UPCOMING_SHOWN,
): T[] {
  return (
    waves
      .filter((wave) => wave.phase === "open")
      // (waves that start on the same day keep the order they came in)
      .sort((a, b) => a.fieldworkStart.localeCompare(b.fieldworkStart))
      .slice(0, count)
  );
}

/**
 * On a wide screen the first wave is a large card and the others sit beside
 * it, two to a row, followed by the two links ("More markets", "Request a
 * wave"). This is how many rows that takes for a number of small cards: the
 * links share the last row; or, when a card is alone in its row, "More
 * markets" completes that row and "Request a wave" has the next one.
 */
export const rowsBesideLead = (small: number) => Math.ceil(small / 2) + 1;

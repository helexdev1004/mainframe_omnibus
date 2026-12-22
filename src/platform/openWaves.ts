import { fill } from "../i18n/fill";

/** The three forms of "+{n} more in other countries" (hero.openMore in the dictionaries). */
export type MoreWavesText = { country: string; countries: string; same: string };

/**
 * The line under the waves of the hero's "Open for booking" card: how many
 * more are open than the card lists.
 *
 * Waves in countries the card does not show are what a visitor is told about
 * ("+2 more in other countries", or "in another country" if they are all in
 * one). If the rest are only later waves in the countries shown, it is their
 * number alone ("+2 more"). Empty when the card lists every open wave.
 */
export function moreOpenWaves(
  shown: { market: string }[],
  rest: { market: string }[],
  text: MoreWavesText,
) {
  if (!rest.length) return "";
  const listed = new Set(shown.map((wave) => wave.market));
  const elsewhere = rest.filter((wave) => !listed.has(wave.market));
  if (!elsewhere.length) return fill(text.same, { n: String(rest.length) });
  const countries = new Set(elsewhere.map((wave) => wave.market)).size;
  return fill(countries === 1 ? text.country : text.countries, { n: String(elsewhere.length) });
}

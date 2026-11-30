// Everything a page needs to render in one language.
//
// These helpers use Intl, so they are meant for Server Components: the
// results are baked into the static HTML and handed to Client Components
// as plain strings, which keeps server and browser output identical.
import europe from "@/data/europe.json";
import { SCHEDULE, type WaveType } from "@/data/schedule";
import type { Locale } from "./config";
import { de } from "./dictionaries/de";
import { en, type Dictionary } from "./dictionaries/en";
import { es } from "./dictionaries/es";
import { fr } from "./dictionaries/fr";
import { it } from "./dictionaries/it";
import { pl } from "./dictionaries/pl";
import { tr } from "./dictionaries/tr";

export type { Dictionary };

const DICTIONARIES: Record<Locale, Dictionary> = { en, fr, it, es, de, pl, tr };

export const getDictionary = (locale: Locale) => DICTIONARIES[locale];

/** Replaces {name} placeholders in a dictionary string. */
export const fill = (template: string, values: Record<string, string>) =>
  template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);

const capitalise = (text: string, locale: Locale) =>
  text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);

export type Market = { key: string; code: string; name: string };

/** The markets with their names in `locale`, sorted the way that language sorts. */
export function getMarkets(locale: Locale): Market[] {
  // English keeps the names the market list was written with.
  const display = locale === "en" ? null : new Intl.DisplayNames([locale], { type: "region" });
  const collator = new Intl.Collator(locale);
  return europe.markets
    .map((market) => ({
      key: market.key,
      code: market.code,
      name: display?.of(market.code.toUpperCase()) ?? market.name,
    }))
    .sort((a, b) => collator.compare(a.name, b.name));
}

export type LocalWave = { code: string; country: string; type: WaveType };
export type LocalMonth = {
  /** the month as a heading, e.g. "December" */
  month: string;
  /** the month as it reads inside a sentence, e.g. "décembre" */
  monthInText: string;
  year: string;
  waves: LocalWave[];
};

/** The wave schedule with month and country names in `locale`. */
export function getSchedule(locale: Locale): LocalMonth[] {
  const names = new Map(getMarkets(locale).map((market) => [market.code, market.name]));
  const monthFormat = new Intl.DateTimeFormat(locale, { month: "long", timeZone: "UTC" });

  return SCHEDULE.map((entry) => {
    const monthInText = monthFormat.format(new Date(Date.UTC(entry.year, entry.month - 1, 15)));
    return {
      month: capitalise(monthInText, locale),
      monthInText,
      year: String(entry.year),
      waves: entry.waves.map(([code, type]) => {
        const country = names.get(code);
        if (!country) throw new Error(`Unknown market "${code}" – see scripts/generate-geo.mjs`);
        return { code, country, type };
      }),
    };
  });
}

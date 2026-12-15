// Everything a page needs to render in one language.
//
// getMarkets uses Intl, so it is meant for Server Components: the results are
// baked into the static HTML and handed to Client Components as plain
// strings, which keeps server and browser output identical.
import data from "@/data/markets.json";
import type { Locale } from "./config";
import { de } from "./dictionaries/de";
import { en, type Dictionary as SiteDictionary } from "./dictionaries/en";
import { platformEn, type PlatformDictionary } from "./dictionaries/en.platform";
import { es } from "./dictionaries/es";
import { platformEs } from "./dictionaries/es.platform";
import { fr } from "./dictionaries/fr";
import { platformFr } from "./dictionaries/fr.platform";
import { platformDe } from "./dictionaries/de.platform";
import { it } from "./dictionaries/it";
import { platformIt } from "./dictionaries/it.platform";
import { pl } from "./dictionaries/pl";
import { platformPl } from "./dictionaries/pl.platform";
import { tr } from "./dictionaries/tr";
import { platformTr } from "./dictionaries/tr.platform";

/**
 * A language's whole copy: the public site's (./dictionaries/<code>.ts) and
 * the platform's (./dictionaries/<code>.platform.ts).
 */
export type Dictionary = SiteDictionary & PlatformDictionary;

const DICTIONARIES: Record<Locale, Dictionary> = {
  en: { ...en, ...platformEn },
  fr: { ...fr, ...platformFr },
  it: { ...it, ...platformIt },
  es: { ...es, ...platformEs },
  de: { ...de, ...platformDe },
  pl: { ...pl, ...platformPl },
  tr: { ...tr, ...platformTr },
};

export const getDictionary = (locale: Locale) => DICTIONARIES[locale];

export { fill } from "./fill";

/** Where a market is: the area map it is on. */
export type Region = "europe" | "north-america" | "south-america" | "asia-pacific";

export type Market = { key: string; code: string; name: string; region: Region };

/** The markets with their names in `locale`, sorted the way that language sorts. */
export function getMarkets(locale: Locale): Market[] {
  // English keeps the names the market list was written with.
  const display = locale === "en" ? null : new Intl.DisplayNames([locale], { type: "region" });
  const collator = new Intl.Collator(locale);
  return data.markets
    .map((market) => ({
      key: market.key,
      code: market.code,
      name: display?.of(market.code.toUpperCase()) ?? market.name,
      region: market.region as Region,
    }))
    .sort((a, b) => collator.compare(a.name, b.name));
}

/** Market names in `locale`, by market code. */
export const getMarketNames = (locale: Locale): Record<string, string> =>
  Object.fromEntries(getMarkets(locale).map((market) => [market.code, market.name]));

import data from "@/data/markets.json";

// The markets a wave can run in (the list itself is in
// scripts/generate-geo.mjs) and the language fieldwork is done in there.
// Questions must be sent in that language.

export const MARKETS: { code: string; name: string; region: string }[] = data.markets.map((market) => ({
  code: market.code,
  name: market.name,
  region: market.region,
}));

/** The areas markets are grouped in, with their English names (the admin dashboard is English). */
export const AREAS = [
  { id: "europe", name: "Europe" },
  { id: "north-america", name: "North America" },
  { id: "south-america", name: "South America" },
  { id: "asia-pacific", name: "Asia & APAC" },
] as const;

const NAMES = new Map(MARKETS.map((market) => [market.code, market.name]));

export const isMarket = (code: unknown): code is string =>
  typeof code === "string" && NAMES.has(code);

/** A market's English name. */
export const marketName = (code: string) => NAMES.get(code) ?? code.toUpperCase();

/** A market's name in a language: English keeps the names the list was written with. */
export function marketNameIn(code: string, locale: string) {
  if (locale === "en") return marketName(code);
  return new Intl.DisplayNames([locale], { type: "region" }).of(code.toUpperCase()) ?? marketName(code);
}

/**
 * Fieldwork languages by market, as ISO 639-1 codes. A market with several
 * lists them all; an admin can change the list on each wave.
 */
const LANGUAGES: Record<string, string[]> = {
  at: ["de"],
  be: ["nl", "fr"],
  bg: ["bg"],
  hr: ["hr"],
  cz: ["cs"],
  dk: ["da"],
  ee: ["et"],
  fi: ["fi"],
  fr: ["fr"],
  de: ["de"],
  gr: ["el"],
  hu: ["hu"],
  ie: ["en"],
  it: ["it"],
  lv: ["lv"],
  lt: ["lt"],
  nl: ["nl"],
  no: ["no"],
  pl: ["pl"],
  pt: ["pt"],
  ro: ["ro"],
  rs: ["sr"],
  sk: ["sk"],
  si: ["sl"],
  es: ["es"],
  se: ["sv"],
  ch: ["de", "fr", "it"],
  tr: ["tr"],
  gb: ["en"],
  // added December 2026. My choice of languages, not yet confirmed by the
  // client; an admin can change them on each wave
  ca: ["en", "fr"],
  us: ["en"],
  mx: ["es"],
  br: ["pt"],
  ar: ["es"],
  co: ["es"],
  pe: ["es"],
  cl: ["es"],
  au: ["en"],
  in: ["en", "hi"],
  jp: ["ja"],
  kr: ["ko"],
  my: ["ms", "en"],
  vn: ["vi"],
  th: ["th"],
  id: ["id"],
};

export const marketLanguages = (code: string) => LANGUAGES[code] ?? ["en"];

/** "German", "Dutch and French", "German, French and Italian" – in `locale`. */
export function languageList(codes: string[], locale: string) {
  const names = new Intl.DisplayNames([locale], { type: "language" });
  const list = new Intl.ListFormat(locale, { style: "long", type: "conjunction" });
  return list.format(codes.map((code) => names.of(code) ?? code));
}

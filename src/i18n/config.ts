// The languages the site is published in. These are NOT the markets the
// omnibus runs in – that longer list lives in scripts/generate-geo.mjs.
//
// English is served at the site root; every other language at /<code>/.
// To add a language: add it here, add a dictionary in ./dictionaries, and
// register that dictionary in ./index.ts.

export const LOCALES = ["en", "fr", "it", "es", "de", "pl", "tr"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";

/** How each language names itself, and the flag shown beside it. */
export const LANGUAGES: Record<Locale, { label: string; flag: string }> = {
  en: { label: "English", flag: "gb" },
  fr: { label: "Français", flag: "fr" },
  it: { label: "Italiano", flag: "it" },
  es: { label: "Español", flag: "es" },
  de: { label: "Deutsch", flag: "de" },
  pl: { label: "Polski", flag: "pl" },
  tr: { label: "Türkçe", flag: "tr" },
};

export const isLocale = (value: string): value is Locale =>
  (LOCALES as readonly string[]).includes(value);

/** A language's homepage. next/link adds the deployment's base path. */
export const localeHref = (locale: Locale) =>
  locale === DEFAULT_LOCALE ? "/" : `/${locale}/`;

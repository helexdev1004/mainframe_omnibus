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

/** A language's homepage, relative to the site (without the base path). */
export const localeHref = (locale: Locale) =>
  locale === DEFAULT_LOCALE ? "/" : `/${locale}/`;

/**
 * The pages that exist in every language, as paths under that language's
 * homepage. A page added here needs a route in both app/(default) and
 * app/[lang].
 */
export const PAGES = {
  home: "",
  register: "register/",
  login: "login/",
  meeting: "meeting/",
  password: "password/",
  schedule: "schedule/",
  portal: "portal/",
} as const;
export type PageKey = keyof typeof PAGES;

// Where the site is mounted (set by next.config.ts for GitHub Pages).
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/**
 * The address of a page in a language, ready for a plain <a href>.
 *
 * Links between pages and between languages are plain anchors on purpose:
 * each one is then an ordinary page load. (With next/link, pages that share
 * a layout swap in place and the router scrolls by itself, which fights the
 * site's own scroll handling.)
 */
export const pageHref = (locale: Locale, page: PageKey = "home") =>
  `${BASE_PATH}${localeHref(locale)}${PAGES[page]}`;

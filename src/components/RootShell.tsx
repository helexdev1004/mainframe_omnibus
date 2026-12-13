import type { Metadata } from "next";
import { Newsreader, Wix_Madefor_Display } from "next/font/google";
import { getDictionary } from "@/i18n";
import {
  DEFAULT_LOCALE,
  LOCALES,
  PAGES,
  localeHref,
  type Locale,
  type PageKey,
} from "@/i18n/config";
import "../app/globals.css";

// latin-ext covers the Polish and Turkish letters
const wix = Wix_Madefor_Display({
  subsets: ["latin", "latin-ext"],
  variable: "--font-wix",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin", "latin-ext"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  variable: "--font-newsreader",
  display: "swap",
});

/**
 * <html> and <body> for a page in one language. Each language tree has its
 * own root layout (app/(default) and app/[lang]) so that <html lang> is
 * right in the static HTML; both render this.
 */
export default function RootShell({
  locale,
  children,
}: {
  locale: Locale;
  children: React.ReactNode;
}) {
  return (
    <html lang={locale} className={`${wix.variable} ${newsreader.variable}`}>
      <body>{children}</body>
    </html>
  );
}

/**
 * Title and description of a page in `locale`. When the deploy tells us the
 * site's public address (SITE_URL), search engines are also told where each
 * language version of the page lives.
 */
export function buildMetadata(locale: Locale, page: PageKey = "home"): Metadata {
  const dictionary = getDictionary(locale);
  const meta =
    page === "home"
      ? dictionary.meta
      : { title: dictionary[page].metaTitle, description: dictionary[page].metaDescription };
  const site = process.env.SITE_URL?.replace(/\/+$/, "");
  const address = (target: Locale) => `${site}${localeHref(target)}${PAGES[page]}`;

  return {
    title: meta.title,
    description: meta.description,
    openGraph: { title: meta.title, description: meta.description, type: "website", locale },
    // pages for people with an account are of no use in search results
    ...((page === "portal" || page === "password") && { robots: { index: false, follow: false } }),
    ...(site && {
      alternates: {
        canonical: address(locale),
        languages: {
          ...Object.fromEntries(LOCALES.map((target) => [target, address(target)])),
          "x-default": address(DEFAULT_LOCALE),
        },
      },
    }),
  };
}
